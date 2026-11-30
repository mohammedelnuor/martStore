import * as roleService from "../services/role.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

// إنشاء دور
export const createRole = asyncHandler(async (req, res) => {
  const role = await roleService.createRole(
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    message: "Role created successfully.",
    data: {
      role,
    },
  });
});

// عرض جميع الأدوار
export const getRoles = asyncHandler(async (req, res) => {
  const result = await roleService.getRoles(
    req.query,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "Roles retrieved successfully.",
    data: result,
  });
});

// عرض دور محدد
export const getRoleById = asyncHandler(async (req, res) => {
  const role = await roleService.getRoleByIdForAdmin(
    req.params.roleId,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "Role retrieved successfully.",
    data: {
      role,
    },
  });
});

// تحديث دور
export const updateRole = asyncHandler(async (req, res) => {
  const role = await roleService.updateRole(
    req.params.roleId,
    req.body,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "Role updated successfully.",
    data: {
      role,
    },
  });
});

// تعطيل دور
export const deleteRole = asyncHandler(async (req, res) => {
  const result = await roleService.deleteRole(
    req.params.roleId,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "Role deactivated successfully.",
    data: result,
  });
});