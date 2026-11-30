import mongoose from "mongoose";

import Role from "../models/Role.js";
import Permission from "../models/Permission.js";
import User from "../models/User.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isSuperAdmin = (actor) =>
  actor?.role?.name === "super_admin";

const ensureAuthenticated = (actor) => {
  if (!actor?.id || !actor?.role?.name) {
    throw createError("Authentication required.", 401);
  }
};

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getRoleById = async (roleId) => {
  if (!mongoose.isValidObjectId(roleId)) {
    throw createError("Invalid role ID.", 422);
  }

  const role = await Role.findById(roleId).populate(
    "permissions",
    "name module action description isActive"
  );

  if (!role) {
    throw createError("Role not found.", 404);
  }

  return role;
};

const ensureRoleIsEditable = (role) => {
  if (role.isSystem || role.name === "super_admin") {
    throw createError(
      "System roles cannot be modified.",
      403
    );
  }
};

const ensureCanManageRole = (role, actor) => {
  if (
    role.name === "super_admin" &&
    !isSuperAdmin(actor)
  ) {
    throw createError(
      "You cannot manage the Super Admin role.",
      403
    );
  }

  if (role.isSystem && !isSuperAdmin(actor)) {
    throw createError(
      "You cannot manage system roles.",
      403
    );
  }
};

const validatePermissionAssignment = async (
  permissionIds,
  actor
) => {
  if (!Array.isArray(permissionIds)) {
    throw createError("Permissions must be an array.", 422);
  }

  const uniqueIds = [...new Set(permissionIds.map(String))];

  if (uniqueIds.length !== permissionIds.length) {
    throw createError(
      "Duplicate permissions are not allowed.",
      422
    );
  }

  for (const id of uniqueIds) {
    if (!mongoose.isValidObjectId(id)) {
      throw createError("Invalid permission ID.", 422);
    }
  }

  const permissions = await Permission.find({
    _id: { $in: uniqueIds },
    isActive: true,
  }).select("_id name module action");

  if (permissions.length !== uniqueIds.length) {
    throw createError(
      "One or more permissions do not exist or are inactive.",
      422
    );
  }

  // المدير العادي لا يستطيع منح صلاحيات لا يمتلكها.
  if (!isSuperAdmin(actor)) {
    const actorPermissions = new Set(
      actor.permissions || []
    );

    const unauthorizedPermission = permissions.find(
      (permission) =>
        !actorPermissions.has(permission.name)
    );

    if (unauthorizedPermission) {
      throw createError(
        "You cannot assign permissions that you do not possess.",
        403
      );
    }
  }

  return permissions.map((permission) => permission._id);
};

// إنشاء دور جديد
export const createRole = async (data, actor) => {
  ensureAuthenticated(actor);

  const name = data.name.toLowerCase();

  if (name === "super_admin") {
    throw createError(
      "The Super Admin role is reserved.",
      403
    );
  }

  const existingRole = await Role.findOne({ name });

  if (existingRole) {
    throw createError(
      "A role with this name already exists.",
      409
    );
  }

  const permissionIds = await validatePermissionAssignment(
    data.permissions || [],
    actor
  );

  try {
    const role = await Role.create({
      name,
      displayName: data.displayName,
      description: data.description,
      permissions: permissionIds,
      isSystem: false,
      isActive: true,
    });

    return getRoleById(role._id);
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "A role with this name already exists.",
        409
      );
    }

    throw error;
  }
};

// عرض جميع الأدوار
export const getRoles = async (query, actor) => {
  ensureAuthenticated(actor);

  const page = Math.max(Number(query.page) || 1, 1);

  const limit = Math.min(
    Math.max(Number(query.limit) || 10, 1),
    100
  );

  const filter = {};

  if (query.search) {
    const search = escapeRegex(query.search.trim());

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      {
        displayName: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive;
  }

  const allowedSortFields = [
    "name",
    "displayName",
    "createdAt",
  ];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.sortOrder === "asc" ? 1 : -1;

  const [roles, total] = await Promise.all([
    Role.find(filter)
      .populate(
        "permissions",
        "name module action description isActive"
      )
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Role.countDocuments(filter),
  ]);

  return {
    roles,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// عرض دور محدد
export const getRoleByIdForAdmin = async (
  roleId,
  actor
) => {
  ensureAuthenticated(actor);

  return getRoleById(roleId);
};

// تحديث دور
export const updateRole = async (
  roleId,
  data,
  actor
) => {
  ensureAuthenticated(actor);

  const role = await getRoleById(roleId);

  ensureCanManageRole(role, actor);
  ensureRoleIsEditable(role);

  if (data.permissions !== undefined) {
    role.permissions = await validatePermissionAssignment(
      data.permissions,
      actor
    );
  }

  if (data.displayName !== undefined) {
    role.displayName = data.displayName;
  }

  if (data.description !== undefined) {
    role.description = data.description;
  }

  if (data.isActive !== undefined) {
    const assignedUsers = await User.countDocuments({
      role: role._id,
      isDeleted: false,
    });

    if (!data.isActive && assignedUsers > 0) {
      throw createError(
        "This role is assigned to users. Reassign them before deactivating it.",
        409
      );
    }

    role.isActive = data.isActive;
  }

  await role.save();

  return getRoleById(role._id);
};

// تعطيل دور بدلاً من حذفه نهائياً
export const deleteRole = async (roleId, actor) => {
  ensureAuthenticated(actor);

  const role = await getRoleById(roleId);

  ensureCanManageRole(role, actor);
  ensureRoleIsEditable(role);

  const assignedUsers = await User.countDocuments({
    role: role._id,
    isDeleted: false,
  });

  if (assignedUsers > 0) {
    throw createError(
      "Cannot deactivate a role assigned to users.",
      409
    );
  }

  role.isActive = false;

  await role.save();

  return {
    id: role._id,
    name: role.name,
    isActive: false,
  };
};