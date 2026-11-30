import mongoose from "mongoose";
import argon2 from "argon2";

import User from "../models/User.js";
import Role from "../models/Role.js";
import RefreshSession from "../models/RefreshSession.js";

const PUBLIC_FIELDS =
  "firstName lastName email phone avatar role status emailVerifiedAt lastLoginAt createdAt updatedAt";

const VALID_STATUSES = [
  "pending",
  "active",
  "blocked",
  "suspended",
];

const MANAGED_ROLES = [
  "sales_manager",
  "inventory_manager",
  "cashier",
  "support",
  "customer",
];

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getActorRole = (actor) => actor?.role?.name;

const isSuperAdmin = (actor) =>
  getActorRole(actor) === "super_admin";

const ensureAuthenticated = (actor) => {
  if (!actor?.id || !actor?.role?.name) {
    throw createError("Authentication required.", 401);
  }
};

const ensureNotSelf = (user, actor) => {
  if (user._id.toString() === actor.id.toString()) {
    throw createError(
      "You cannot perform this action on your own account.",
      403
    );
  }
};

const ensureNotSuperAdminTarget = (user, actor) => {
  if (
    user.role?.name === "super_admin" &&
    !isSuperAdmin(actor)
  ) {
    throw createError(
      "You cannot manage the Super Admin account.",
      403
    );
  }
};

const ensureRoleAssignmentAllowed = (role, actor) => {
  if (isSuperAdmin(actor)) {
    return;
  }

  if (!MANAGED_ROLES.includes(role.name)) {
    throw createError(
      "You are not allowed to assign this role.",
      403
    );
  }
};

const getActiveRole = async (roleId) => {
  if (!mongoose.isValidObjectId(roleId)) {
    throw createError("Invalid role ID.", 422);
  }

  const role = await Role.findOne({
    _id: roleId,
    isActive: true,
  });

  if (!role) {
    throw createError("Role not found or inactive.", 404);
  }

  return role;
};

const getManagedUser = async (userId, actor) => {
  ensureAuthenticated(actor);

  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Invalid user ID.", 422);
  }

  const user = await User.findOne({
    _id: userId,
    isDeleted: false,
  }).populate("role", "name displayName");

  if (!user) {
    throw createError("User not found.", 404);
  }

  ensureNotSuperAdminTarget(user, actor);

  return user;
};

const handleDuplicateEmail = (error) => {
  if (error?.code === 11000) {
    throw createError(
      "An account with this email already exists.",
      409
    );
  }

  throw error;
};

const revokeUserSessions = async (
  userId,
  reason = "admin_action"
) => {
  await RefreshSession.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
        revocationReason: reason,
      },
    }
  );
};

const getSafeUser = async (userId) => {
  return User.findById(userId)
    .select(PUBLIC_FIELDS)
    .populate("role", "name displayName");
};

// إنشاء مستخدم أو موظف
export const createUser = async (data, actor) => {
  ensureAuthenticated(actor);

  const role = await getActiveRole(data.roleId);

  ensureRoleAssignmentAllowed(role, actor);

  const existingUser = await User.findOne({
    email: data.email.toLowerCase(),
  });

  if (existingUser) {
    throw createError(
      "An account with this email already exists.",
      409
    );
  }

  const passwordHash = await argon2.hash(data.password, {
    type: argon2.argon2id,
  });

  try {
    const user = await User.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone || undefined,
      passwordHash,
      role: role._id,
      status: data.status || "active",

      // الحساب الذي ينشئه المدير لا يحتاج إلى
      // تفعيل عبر البريد في هذه المرحلة.
      emailVerifiedAt:
        data.status === "pending" ? null : new Date(),
    });

    return getSafeUser(user._id);
  } catch (error) {
    handleDuplicateEmail(error);
  }
};

// عرض المستخدمين
export const getUsers = async (query, actor) => {
  ensureAuthenticated(actor);

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(
    Math.max(Number(query.limit) || 10, 1),
    100
  );

  const filter = {
    isDeleted: false,
  };

  if (query.search) {
    const search = escapeRegex(query.search.trim());

    filter.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.role) {
    const role = await Role.findOne({
      name: query.role,
      isActive: true,
    });

    if (!role) {
      throw createError("Role not found.", 404);
    }

    filter.role = role._id;
  }

  // المدير العادي لا يرى حساب Super Admin
  if (!isSuperAdmin(actor)) {
    const superAdminRole = await Role.findOne({
      name: "super_admin",
    });

    if (superAdminRole) {
      filter.role = {
        ...(filter.role &&
        typeof filter.role === "object" &&
        !mongoose.isValidObjectId(filter.role)
          ? filter.role
          : {}),
        $ne: superAdminRole._id,
      };
    }
  }

  const allowedSortFields = [
    "createdAt",
    "firstName",
    "lastName",
    "email",
    "status",
  ];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.sortOrder === "asc" ? 1 : -1;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_FIELDS)
      .populate("role", "name displayName")
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  return {
    users,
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

// عرض مستخدم واحد
export const getUserById = async (userId, actor) => {
  const user = await getManagedUser(userId, actor);

  return user.toObject({
    transform: (doc, ret) => {
      delete ret.passwordHash;
      delete ret.passwordChangedAt;
      delete ret.failedLoginAttempts;
      delete ret.lockUntil;
      delete ret.emailVerificationTokenHash;
      delete ret.emailVerificationExpiresAt;
      delete ret.passwordResetTokenHash;
      delete ret.passwordResetExpiresAt;
      delete ret.isDeleted;
      delete ret.deletedAt;

      return ret;
    },
  });
};

// تحديث بيانات المستخدم
export const updateUser = async (
  userId,
  data,
  actor
) => {
  const user = await getManagedUser(userId, actor);

  ensureNotSelf(user, actor);

  const updates = {};

  if (data.firstName !== undefined) {
    updates.firstName = data.firstName;
  }

  if (data.lastName !== undefined) {
    updates.lastName = data.lastName;
  }

  if (data.phone !== undefined) {
    updates.phone = data.phone;
  }

  if (data.roleId !== undefined) {
    const role = await getActiveRole(data.roleId);

    ensureRoleAssignmentAllowed(role, actor);

    updates.role = role._id;
  }

  let emailChanged = false;

  if (data.email !== undefined) {
    const newEmail = data.email.toLowerCase();

    if (newEmail !== user.email) {
      const existingUser = await User.findOne({
        email: newEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        throw createError(
          "An account with this email already exists.",
          409
        );
      }

      updates.email = newEmail;
      updates.emailVerifiedAt = null;
      updates.status = "pending";

      user.emailVerificationTokenHash = undefined;
      user.emailVerificationExpiresAt = undefined;

      emailChanged = true;
    }
  }

  Object.assign(user, updates);

  try {
    await user.save();
  } catch (error) {
    handleDuplicateEmail(error);
  }

  if (emailChanged) {
    await revokeUserSessions(user._id, "admin_action");
  }

  return getSafeUser(user._id);
};

// تغيير حالة المستخدم
export const updateUserStatus = async (
  userId,
  status,
  actor
) => {
  if (!VALID_STATUSES.includes(status)) {
    throw createError("Invalid user status.", 422);
  }

  const user = await getManagedUser(userId, actor);

  ensureNotSelf(user, actor);

  if (user.status === status) {
    return getSafeUser(user._id);
  }

  user.status = status;

  await user.save();

  if (
    ["blocked", "suspended", "pending"].includes(status)
  ) {
    await revokeUserSessions(
      user._id,
      "account_blocked"
    );
  }

  return getSafeUser(user._id);
};

// حذف المستخدم - Soft Delete
export const deleteUser = async (userId, actor) => {
  const user = await getManagedUser(userId, actor);

  ensureNotSelf(user, actor);

  user.isDeleted = true;
  user.deletedAt = new Date();
  user.status = "blocked";

  await user.save();

  await revokeUserSessions(
    user._id,
    "admin_action"
  );

  return {
    id: user._id,
    deleted: true,
  };
};