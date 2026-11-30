import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const roleNameSchema = z
  .string()
  .trim()
  .min(3, "Role name must contain at least 3 characters.")
  .max(50, "Role name cannot exceed 50 characters.")
  .regex(
    /^[a-z][a-z0-9_]*$/,
    "Role name must start with a lowercase letter and contain only lowercase letters, numbers, and underscores."
  )
  .transform((value) => value.toLowerCase());

const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Display name must contain at least 2 characters.")
  .max(80, "Display name cannot exceed 80 characters.");

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "Description cannot exceed 500 characters.")
  .nullable()
  .optional();

const permissionIdsSchema = z
  .array(
    z.string().regex(
      objectIdRegex,
      "Invalid permission ID."
    )
  )
  .max(200, "Too many permissions.")
  .refine(
    (permissions) =>
      new Set(permissions).size === permissions.length,
    {
      message: "Duplicate permission IDs are not allowed.",
    }
  );

// إنشاء دور جديد
export const createRoleSchema = z
  .object({
    name: roleNameSchema,
    displayName: displayNameSchema,
    description: descriptionSchema,
    permissions: permissionIdsSchema.default([]),
  })
  .strict();

// تحديث بيانات الدور
export const updateRoleSchema = z
  .object({
    displayName: displayNameSchema.optional(),
    description: descriptionSchema,
    permissions: permissionIdsSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// التحقق من معرف الدور
export const roleIdParamsSchema = z
  .object({
    roleId: z
      .string()
      .regex(objectIdRegex, "Invalid role ID."),
  })
  .strict();

// التحقق من معاملات عرض الأدوار
export const roleListQuerySchema = z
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

    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),

    sortBy: z
      .enum(["name", "displayName", "createdAt"])
      .default("createdAt"),

    sortOrder: z
      .enum(["asc", "desc"])
      .default("desc"),
  })
  .strict();