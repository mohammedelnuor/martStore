import { Router } from "express";

import * as permissionController from "../controllers/permission.controller.js";

import {
  protect,
  authorize,
} from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.js";

import {
  createPermissionSchema,
  updatePermissionSchema,
  permissionIdParamsSchema,
  permissionListQuerySchema,
} from "../validators/permission.validator.js";

const router = Router();

// جميع المسارات تتطلب تسجيل الدخول
router.use(protect);

// إنشاء صلاحية جديدة
router.post(
  "/",
  authorize("permissions.create"),
  validate(createPermissionSchema),
  permissionController.createPermission
);

// عرض جميع الصلاحيات
router.get(
  "/",
  authorize("permissions.view"),
  validate(permissionListQuerySchema, "query"),
  permissionController.getPermissions
);

// عرض صلاحية محددة
router.get(
  "/:permissionId",
  authorize("permissions.view"),
  validate(permissionIdParamsSchema, "params"),
  permissionController.getPermissionById
);

// تحديث صلاحية
router.patch(
  "/:permissionId",
  authorize("permissions.update"),
  validate(permissionIdParamsSchema, "params"),
  validate(updatePermissionSchema),
  permissionController.updatePermission
);

export default router;