import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const moduleSchema = z
  .string()
  .trim()
  .min(2)
  .max(50)
  .regex(/^[a-z][a-z0-9_]*$/);

const actionSchema = z
  .string()
  .trim()
  .min(2)
  .max(50)
  .regex(/^[a-z][a-z0-9_]*$/);

const nameSchema = z
  .string()
  .trim()
  .min(3)
  .max(100)
  .regex(/^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/);

const descriptionSchema = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .optional();

// إنشاء صلاحية
export const createPermissionSchema = z
  .object({
    name: nameSchema,
    module: moduleSchema,
    action: actionSchema,
    description: descriptionSchema,
  })
  .strict()
  .refine(
    (data) => data.name === `${data.module}.${data.action}`,
    {
      message: "Permission name must match module.action.",
      path: ["name"],
    }
  );

// تحديث بيانات الصلاحية
export const updatePermissionSchema = z
  .object({
    description: descriptionSchema,
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// التحقق من معرف الصلاحية
export const permissionIdParamsSchema = z
  .object({
    permissionId: z
      .string()
      .regex(objectIdRegex, "Invalid permission ID."),
  })
  .strict();

// البحث وعرض الصلاحيات
export const permissionListQuerySchema = z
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
      .default(50),

    search: z
      .string()
      .trim()
      .max(100)
      .optional(),

    module: z
      .string()
      .trim()
      .max(50)
      .optional(),

    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),

    sortBy: z
      .enum(["name", "module", "action", "createdAt"])
      .default("module"),

    sortOrder: z
      .enum(["asc", "desc"])
      .default("asc"),
  })
  .strict();