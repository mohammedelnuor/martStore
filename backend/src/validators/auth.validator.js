import { z } from "zod";
const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254)
  .transform((value) => value.toLowerCase());

const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters.")
  .max(128, "Password cannot exceed 128 characters.");

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must contain at least 2 characters.")
  .max(50, "Name cannot exceed 50 characters.");


export const registerSchema = z
  .object({
    firstName: nameSchema,

    lastName: nameSchema,

    email: emailSchema,

    phone: z
      .string()
      .trim()
      .max(25)
      .optional()
      .nullable(),

    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,

    password: z
      .string()
      .min(1, "Password is required.")
      .max(128),
  })
  .strict();


export const emailOnlySchema = z
  .object({
    email: emailSchema,
  })
  .strict();


export const verifyEmailSchema = z
  .object({
    token: z
      .string()
      .min(32)
      .max(256),
  })
  .strict();



export const refreshTokenSchema = z
  .object({
    refreshToken: z
      .string()
      .min(1)
      .max(4096),
  })
  .strict();

export const forgotPasswordSchema = emailOnlySchema;
export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .min(32)
      .max(256),

    newPassword: passwordSchema,
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1)
      .max(128),

    newPassword: passwordSchema,
  })
  .strict();