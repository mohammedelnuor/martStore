import { Router } from "express";

import * as userController from "../controllers/user.controller.js";

import {
  protect,
  authorize,
} from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.js";

import {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
  userListQuerySchema,
} from "../validators/user.validator.js";

const router = Router();

router.use(protect);

// إنشاء مستخدم أو موظف
router.post(
  "/",
  authorize("users.create"),
  validate(createUserSchema),
  userController.createUser
);

// عرض جميع المستخدمين
router.get(
  "/",
  authorize("users.view"),
  validate(userListQuerySchema, "query"),
  userController.getUsers
);

// عرض مستخدم محدد
router.get(
  "/:userId",
  authorize("users.view"),
  validate(userIdParamsSchema, "params"),
  userController.getUserById
);

// تحديث بيانات المستخدم
router.patch(
  "/:userId",
  authorize("users.update"),
  validate(userIdParamsSchema, "params"),
  validate(updateUserSchema),
  userController.updateUser
);

// تغيير حالة المستخدم
router.patch(
  "/:userId/status",
  authorize("users.block"),
  validate(userIdParamsSchema, "params"),
  validate(updateUserStatusSchema),
  userController.updateUserStatus
);

// حذف المستخدم
router.delete(
  "/:userId",
  authorize("users.delete"),
  validate(userIdParamsSchema, "params"),
  userController.deleteUser
);

export default router;