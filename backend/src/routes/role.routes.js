import { Router } from "express";

import * as roleController from "../controllers/role.controller.js";

import {
  protect,
  authorize,
} from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.js";

import {
  createRoleSchema,
  updateRoleSchema,
  roleIdParamsSchema,
  roleListQuerySchema,
} from "../validators/role.validator.js";

const router = Router();

// جميع المسارات تتطلب تسجيل الدخول
router.use(protect);

// إنشاء دور جديد
router.post(
  "/",
  authorize("roles.create"),
  validate(createRoleSchema),
  roleController.createRole
);

// عرض جميع الأدوار
router.get(
  "/",
  authorize("roles.view"),
  validate(roleListQuerySchema, "query"),
  roleController.getRoles
);

// عرض دور محدد
router.get(
  "/:roleId",
  authorize("roles.view"),
  validate(roleIdParamsSchema, "params"),
  roleController.getRoleById
);

// تحديث دور
router.patch(
  "/:roleId",
  authorize("roles.update"),
  validate(roleIdParamsSchema, "params"),
  validate(updateRoleSchema),
  roleController.updateRole
);

// تعطيل دور
router.delete(
  "/:roleId",
  authorize("roles.delete"),
  validate(roleIdParamsSchema, "params"),
  roleController.deleteRole
);

export default router;