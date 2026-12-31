import mongoose from "mongoose";
import { ENV } from "./env.js";

let pending;
export const isDatabaseReady = () => mongoose.connection.readyState === 1;
export async function connectDB() {
  if (isDatabaseReady()) return mongoose.connection;
  if (!ENV.MONGO_URI) throw new Error("MONGO_URI is not configured");
  if (!pending) {
    pending = mongoose.connect(ENV.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      bufferCommands: false,
    }).then(({ connection }) => connection).finally(() => { pending = undefined; });
  }
  return pending;
}
