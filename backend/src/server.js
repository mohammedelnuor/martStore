import app from "./app.js";

import mongoose from "mongoose";

import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import { logger } from "./config/logger.js";

let server;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Start Express Server
    server = app.listen(env.PORT, () => {
      logger.info(
        `martStore server running on port ${env.PORT}`
      );
    });

  } catch (error) {
    logger.fatal(
      { error: error.message },
      "Failed to start server"
    );

    process.exit(1);
  }
};

// Graceful Shutdown
const shutdown = async (signal) => {
  logger.info(`${signal} received. Starting shutdown...`);

  if (server) {
    server.close(async () => {
      try {
        await mongoose.disconnect();

        logger.info("MongoDB disconnected successfully");

        process.exit(0);
      } catch (error) {
        logger.error(
          { error: error.message },
          "Shutdown error"
        );

        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();