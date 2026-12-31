import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createApp } from "../src/app.js";
import { clerkWebhook } from "../src/routes/clerk-webhook.js";
import { createUserEventHandler, clerkProfile } from "../src/services/user-sync.js";

const noopAuth = (_req, _res, next) => next();
const withServer = async (app, callback) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  try { await callback(`http://127.0.0.1:${server.address().port}`); }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
};

test("liveness works even when MongoDB is down; readiness and chat report 503", async () => {
  const app = createApp({ databaseReady: () => false, auth: noopAuth });
  await withServer(app, async base => {
    assert.equal((await fetch(base + "/health")).status, 200);
    const ready = await fetch(base + "/ready");
    assert.equal(ready.status, 503);
    assert.equal((await ready.json()).database, "disconnected");
    assert.equal((await fetch(base + "/api/chat/token")).status, 503);
  });
});

test("ready database yields 200 and an unsigned webhook is rejected", async () => {
  const webhook = clerkWebhook({ signingSecret: "whsec_" + Buffer.alloc(32, 1).toString("base64"), handle: async () => assert.fail("unsigned event ran") });
  await withServer(createApp({ databaseReady: () => true, auth: noopAuth, webhook }), async base => {
    assert.equal((await fetch(base + "/ready")).status, 200);
    assert.equal((await fetch(base + "/api/webhooks/clerk", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status, 400);
  });
});

test("signature-verifies exact webhook bytes, then acknowledges successful delivery", async () => {
  const key = Buffer.alloc(32, 3);
  const secret = "whsec_" + key.toString("base64");
  const events = [];
  const webhook = clerkWebhook({ signingSecret: secret, handle: async evt => events.push(evt.type) });
  const body = JSON.stringify({ object: "event", type: "user.created", data: { id: "user_test" } }, null, 2);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const id = "msg_test";
  const signature = "v1," + createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  await withServer(createApp({ databaseReady: () => true, auth: noopAuth, webhook }), async base => {
    let result = await fetch(base + "/api/webhooks/clerk", { method: "POST", headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": timestamp, "svix-signature": signature }, body });
    assert.equal(result.status, 204);
    result = await fetch(base + "/api/webhooks/clerk", { method: "POST", headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": timestamp, "svix-signature": signature }, body: body + " " });
    assert.equal(result.status, 400);
    assert.deepEqual(events, ["user.created"]);
  });
});

test("Clerk sync selects primary email and retries safely using upsert", async () => {
  const data = { id: "user_123", email_addresses: [{ id: "other", email_address: "other@example.test" }, { id: "primary", email_address: "primary@example.test" }], primary_email_address_id: "primary", first_name: "John", last_name: "Doe", image_url: "https://example.test/avatar" };
  assert.equal(clerkProfile(data).email, "primary@example.test");
  const writes = [];
  const stream = [];
  const handle = createUserEventHandler({ connect: async () => {}, users: { updateOne: async (...args) => writes.push(args), deleteOne: async (...args) => writes.push(args) }, upsert: async value => stream.push(value), remove: async id => stream.push(id), add: async () => {} });
  await handle({ type: "user.created", data });
  await handle({ type: "user.created", data });
  assert.equal(writes.length, 2);
  assert.deepEqual(writes[0], writes[1]);
  assert.equal(writes[0][2].upsert, true);
  assert.equal(stream[0].id, "user_123");
  await handle({ type: "user.deleted", data: { id: "user_123" } });
  assert.deepEqual(writes[2], [{ clerkId: "user_123" }]);
});

test("webhook failure remains retryable rather than dropping an event", async () => {
  const webhook = clerkWebhook({ signingSecret: "test", verify: async () => ({ type: "user.created" }), handle: async () => { throw new Error("DB down"); } });
  await withServer(createApp({ databaseReady: () => false, auth: noopAuth, webhook }), async base => {
    assert.equal((await fetch(base + "/api/webhooks/clerk", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status, 503);
  });
});

test("chat token rejects missing or machine-only identity before invoking Stream", async () => {
  for (const auth of [null, { isAuthenticated: false }, { isAuthenticated: true, userId: null }]) {
    const middleware = (req, _res, next) => { req.auth = () => auth; next(); };
    await withServer(createApp({ databaseReady: () => true, auth: middleware }), async base => {
      assert.equal((await fetch(base + "/api/chat/token")).status, 401);
    });
  }
});
