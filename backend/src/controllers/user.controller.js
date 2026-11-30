import * as userService from "../services/user.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

// إنشاء مستخدم أو موظف
export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body, req.user);

  res.status(201).json({
    success: true,
    message: "User created successfully.",
    data: {
      user,
    },
  });
});

// عرض جميع المستخدمين والموظفين
export const getUsers = asyncHandler(async (req, res) => {
  const result = await userService.getUsers(req.query, req.user);

  res.status(200).json({
    success: true,
    message: "Users retrieved successfully.",
    data: result,
  });
});

// عرض مستخدم واحد
export const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(
    req.params.userId,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "User retrieved successfully.",
    data: {
      user,
    },
  });
});

// تحديث بيانات المستخدم
export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(
    req.params.userId,
    req.body,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "User updated successfully.",
    data: {
      user,
    },
  });
});

// تغيير حالة المستخدم
export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(
    req.params.userId,
    req.body.status,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "User status updated successfully.",
    data: {
      user,
    },
  });
});

// حذف المستخدم (Soft Delete)
export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.userId, req.user);

  res.status(200).json({
    success: true,
    message: "User deleted successfully.",
  });
});