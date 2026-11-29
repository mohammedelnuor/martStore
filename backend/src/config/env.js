import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().default(4000),

  CLIENT_URL: z.string().url(),

  MONGODB_URI: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32),

  JWT_REFRESH_SECRET: z.string().min(32),

  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),

  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  COOKIE_SECRET: z.string().min(32),

  EMAIL_HOST: z.string().default("smtp.gmail.com"),

  EMAIL_PORT: z.coerce.number().default(587),

  EMAIL_USER: z.string().optional(),

  EMAIL_PASSWORD: z.string().optional(),

  EMAIL_FROM: z.string().optional(),

  STORE_EMAIL: z.string().optional(),
});

const validation = envSchema.safeParse(process.env);

if (!validation.success) {
  console.error("Environment configuration error:");

  console.error(validation.error.flatten().fieldErrors);

  process.exit(1);
}

export const env = Object.freeze(validation.data);