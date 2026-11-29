import pino from "pino";

import { env } from "./env.js";

export const logger = pino({
  level: env.NODE_ENV === "production"
    ? "info"
    : "debug",

  redact: {
    paths: [
      "password",
      "token",
      "accessToken",
      "refreshToken",
      "authorization",
      "req.headers.authorization",
      "req.headers.cookie",
    ],

    censor: "[REDACTED]",
  },

  transport:
    env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",

          options: {
            colorize: true,
            translateTime: "SYS:standard",
          },
        }
      : undefined,
});