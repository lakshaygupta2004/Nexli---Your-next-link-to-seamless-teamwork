import "../instrument.mjs";
import { ENV } from "./config/env.js";
import { connectDB, isDatabaseReady } from "./config/db.js";
import { createApp } from "./app.js";

const app = createApp();
let retryTimer;
async function maintainConnection() {
  if (!isDatabaseReady()) {
    try { await connectDB(); console.log("MongoDB connected"); }
    catch (error) { console.error("MongoDB unavailable; retrying", error.code || error.name); }
  }
  retryTimer = setTimeout(maintainConnection, 30000);
  retryTimer.unref();
}
const server = app.listen(ENV.PORT, () => {
  console.log("Nexli listening on port", ENV.PORT);
  maintainConnection();
});
process.once("SIGTERM", () => {
  clearTimeout(retryTimer);
  server.close(() => process.exit(0));
});
