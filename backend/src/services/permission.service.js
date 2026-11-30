import mongoose from "mongoose";

import Permission from "../models/Permission.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const ensureAuthenticated = (actor) => {
  if (!actor?.id || !actor?.role?.name) {
    throw createError("Authentication required.", 401);
  }
};

const ensureSuperAdmin = (actor) => {
  ensureAuthenticated(actor);

  if (actor.role.name !== "super_admin") {
    throw createError(
      "Only the Super Admin can manage system permissions.",
      403
    );
  }
};

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const handleDuplicateError = (error) => {
  if (error?.code === 11000) {
    throw createError(
      "This permission already exists.",
      409
    );
  }

  throw error;
};

// إنشاء صلاحية جديدة
export const createPermission = async (data, actor) => {
  ensureSuperAdmin(actor);

  const name = `${data.module}.${data.action}`.toLowerCase();

  const existingPermission = await Permission.findOne({
    $or: [
      { name },
      {
        module: data.module,
        action: data.action,
      },
    ],
  });

  if (existingPermission) {
    throw createError(
      "A permission with this name already exists.",
      409
    );
  }

  try {
    const permission = await Permission.create({
      name,
      module: data.module,
      action: data.action,
      description: data.description,
      isActive: true,
    });

    return permission;
  } catch (error) {
    handleDuplicateError(error);
  }
};

// عرض جميع الصلاحيات
export const getPermissions = async (query, actor) => {
  ensureAuthenticated(actor);

  const page = Math.max(Number(query.page) || 1, 1);

  const limit = Math.min(
    Math.max(Number(query.limit) || 50, 1),
    100
  );

  const filter = {};

  if (query.search) {
    const search = escapeRegex(query.search.trim());

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { module: { $regex: search, $options: "i" } },
      { action: { $regex: search, $options: "i" } },
      {
        description: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  if (query.module) {
    filter.module = query.module;
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive;
  }

  const allowedSortFields = [
    "name",
    "module",
    "action",
    "createdAt",
  ];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "module";

  const sortOrder = query.sortOrder === "desc" ? -1 : 1;

  const [permissions, total] = await Promise.all([
    Permission.find(filter)
      .sort({ [sortBy]: sortOrder, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Permission.countDocuments(filter),
  ]);

  return {
    permissions,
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

// عرض صلاحية واحدة
export const getPermissionById = async (
  permissionId,
  actor
) => {
  ensureAuthenticated(actor);

  if (!mongoose.isValidObjectId(permissionId)) {
    throw createError("Invalid permission ID.", 422);
  }

  const permission = await Permission.findById(permissionId);

  if (!permission) {
    throw createError("Permission not found.", 404);
  }

  return permission;
};

// تحديث وصف الصلاحية أو تفعيلها وتعطيلها
export const updatePermission = async (
  permissionId,
  data,
  actor
) => {
  ensureSuperAdmin(actor);

  if (!mongoose.isValidObjectId(permissionId)) {
    throw createError("Invalid permission ID.", 422);
  }

  const permission = await Permission.findById(permissionId);

  if (!permission) {
    throw createError("Permission not found.", 404);
  }

  if (data.description !== undefined) {
    permission.description = data.description;
  }

  if (data.isActive !== undefined) {
    permission.isActive = data.isActive;
  }

  await permission.save();

  return permission;
};