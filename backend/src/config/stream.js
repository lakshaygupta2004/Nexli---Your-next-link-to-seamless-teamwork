import { StreamChat } from "stream-chat";
import { ENV } from "./env.js";

let streamClient;
const getClient = () => {
  if (!ENV.STREAM_API_KEY || !ENV.STREAM_API_SECRET) throw new Error("Stream is not configured");
  return streamClient ??= StreamChat.getInstance(ENV.STREAM_API_KEY, ENV.STREAM_API_SECRET);
};
export const upsertStreamUser = (data) => getClient().upsertUser(data);
export async function deleteStreamUser(id) {
  try { return await getClient().deleteUser(id); }
  catch (error) { if (error.response?.status !== 404 && error.status !== 404) throw error; }
}
export const generateStreamToken = (id) => getClient().createToken(id, Math.floor(Date.now() / 1000) + 3600);

export async function addUserToPublicChannels(id) {
  // Paginate to include channels beyond Stream's default page size.
  for (let offset = 0; ; offset += 30) {
    const channels = await getClient().queryChannels({ discoverable: true }, { cid: 1 }, { state: false, watch: false, limit: 30, offset });
    for (const channel of channels) {
      // Stream addMembers is idempotent for existing members.
      await channel.addMembers([id]);
    }
    if (channels.length < 30) break;
  }
}
