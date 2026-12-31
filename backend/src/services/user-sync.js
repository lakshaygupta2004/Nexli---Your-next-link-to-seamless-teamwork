import { User } from "../models/user.model.js";
import { connectDB } from "../config/db.js";
import { addUserToPublicChannels, deleteStreamUser, upsertStreamUser } from "../config/stream.js";

export function clerkProfile(data) {
  const email = data.email_addresses?.find(e => e.id === data.primary_email_address_id)?.email_address
    ?? data.email_addresses?.[0]?.email_address;
  if (typeof data.id !== "string" || !data.id || !email) throw new Error("Invalid Clerk user event");
  const name = [data.first_name, data.last_name].filter(Boolean).join(" ").trim() || email;
  return { clerkId: data.id, email, name, image: data.image_url || "https://img.clerk.com/static/avatar.png" };
}

export function createUserEventHandler({ connect = connectDB, users = User, upsert = upsertStreamUser, remove = deleteStreamUser, add = addUserToPublicChannels } = {}) {
  return async function handle(event) {
    if (!["user.created", "user.updated", "user.deleted"].includes(event.type)) return;
    await connect();
    if (event.type === "user.deleted") {
      if (typeof event.data?.id !== "string" || !event.data.id) throw new Error("Invalid Clerk user event");
      await remove(event.data.id);
      await users.deleteOne({ clerkId: event.data.id });
      return;
    }
    const profile = clerkProfile(event.data);
    // Upsert permits duplicate/retried webhook delivery without duplicate DB records.
    await users.updateOne({ clerkId: profile.clerkId }, { $set: profile }, { upsert: true, runValidators: true });
    await upsert({ id: profile.clerkId, name: profile.name, image: profile.image });
    if (event.type === "user.created") await add(profile.clerkId);
  };
}
