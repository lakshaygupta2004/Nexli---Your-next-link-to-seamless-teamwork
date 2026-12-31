import test from "node:test";
import assert from "node:assert/strict";
import { User } from "../src/models/user.model.js";

test("user schema accepts the Clerk sync payload without a database connection", async () => {
  const user = new User({
    clerkId: "user_test",
    email: "user@example.test",
    name: "Example User",
    image: "https://example.test/avatar",
  });
  await assert.doesNotReject(() => user.validate());
  assert.equal(user.clerkId, "user_test");
});

test("user schema rejects incomplete sync payload", async () => {
  await assert.rejects(new User({ clerkId: "user_test" }).validate(), (error) => {
    for (const field of ["email", "name", "image"]) {
      assert.equal(error.errors?.[field]?.kind, "required");
    }
    return true;
  });
});
