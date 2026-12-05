import http from "http";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { assertProductionConfig } from "./config/productionChecks.js";
import { initSocket, closeSocket } from "./config/socket.js";
import { startJobs, stopJobs } from "./jobs/index.js";

let server;

const start = async () => {
  assertProductionConfig(env); // refuses to start production with an unsafe setup
  await connectDB();
  server = http.createServer(app);
  initSocket(server); // live notifications share the same port
  server.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port} [${env.nodeEnv}]`);
    // startJobs();
        if (env.runJobs) startJobs();
  });
};

const shutdown = async (signal) => {
  console.log(`\n${signal} received, shutting down...`);
  stopJobs();
  // closes the live connections and the HTTP server, then the database
  closeSocket(() => {
    disconnectDB().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
  shutdown("unhandledRejection");
});

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});