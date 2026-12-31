import { verifyWebhook } from "@clerk/express/webhooks";
import { createUserEventHandler } from "../services/user-sync.js";
export function clerkWebhook({ verify = verifyWebhook, handle = createUserEventHandler(), signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET } = {}) {
  return async (req, res) => {
    if (!signingSecret) return res.status(503).json({ message: "Webhook is not configured" });
    let event;
    try { event = await verify(req, { signingSecret }); }
    catch { return res.status(400).json({ message: "Invalid webhook signature" }); }
    try {
      await handle(event);
      return res.sendStatus(204);
    } catch {
      // Non-2xx lets Clerk retry transient MongoDB or Stream errors.
      console.error("Clerk user synchronization failed");
      return res.status(503).json({ message: "User synchronization temporarily unavailable" });
    }
  };
}
