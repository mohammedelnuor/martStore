import mongoose from "mongoose";

import { env } from "./env.js";

import { logger } from "./logger.js";

export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    logger.info("MongoDB connected successfully");

  } catch (error) {
    logger.error(
      { error: error.message },
      "MongoDB connection failed"
    );

    throw error;
  }
};

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB disconnected");
});

mongoose.connection.on("error", (error) => {
  logger.error(
    { error: error.message },
    "MongoDB connection error"
  );
});