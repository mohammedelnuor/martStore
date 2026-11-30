import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const userStatuses = [
  "pending",
  "active",
  "blocked",
  "suspended",
];

const userStatusSchema = z.enum(userStatuses);

const firstNameSchema = z
  .string()
  .trim()
  .min(2, "First name must contain at least 2 characters.")
  .max(50, "First name cannot exceed 50 characters.");

const lastNameSchema = z
  .string()
  .trim()
  .min(2, "Last name must contain at least 2 characters.")
  .max(50, "Last name cannot exceed 50 characters.");

const emailSchema = z
  .string()
  .trim()
  .email("Please provide a valid email address.")
  .max(254)
  .transform((value) => value.toLowerCase());

const phoneSchema = z
  .string()
  .trim()
  .max(25, "Phone number cannot exceed 25 characters.")
  .nullable()
  .optional();

const roleIdSchema = z
  .string()
  .regex(objectIdRegex, "Invalid role ID.");

const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters.")
  .max(128, "Password cannot exceed 128 characters.");

// إنشاء مستخدم أو موظف
export const createUserSchema = z
  .object({
    firstName: firstNameSchema,
    lastName: lastNameSchema,
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    roleId: roleIdSchema,
    status: userStatusSchema.default("active"),
  })
  .strict();

// تحديث بيانات المستخدم
export const updateUserSchema = z
  .object({
    firstName: firstNameSchema.optional(),
    lastName: lastNameSchema.optional(),
    email: emailSchema.optional(),
    phone: phoneSchema,
    roleId: roleIdSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// تحديث حالة المستخدم
export const updateUserStatusSchema = z
  .object({
    status: userStatusSchema,
  })
  .strict();

// التحقق من معرف المستخدم
export const userIdParamsSchema = z
  .object({
    userId: z
      .string()
      .regex(objectIdRegex, "Invalid user ID."),
  })
  .strict();

// التحقق من معاملات البحث والقائمة
export const userListQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(10),

    search: z
      .string()
      .trim()
      .max(100)
      .optional(),

    status: userStatusSchema.optional(),

    role: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .optional(),

    sortBy: z
      .enum([
        "createdAt",
        "firstName",
        "lastName",
        "email",
        "status",
      ])
      .default("createdAt"),

    sortOrder: z
      .enum(["asc", "desc"])
      .default("desc"),
  })
  .strict();