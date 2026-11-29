import mongoose from "mongoose";
import argon2 from "argon2";
import crypto from "node:crypto";

import User from "../models/User.js";
import Role from "../models/Role.js";
import RefreshSession from "../models/RefreshSession.js";

import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateFamilyId,
} from "../utils/auth.utils.js";

import { sendEmail } from "./email.service.js";

// ============================================
// Configuration
// ============================================

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_DURATION = 15 * 60 * 1000;

const EMAIL_VERIFICATION_DURATION = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_DURATION = 15 * 60 * 1000;

// ============================================
// Custom Error
// ============================================

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ============================================
// Helpers
// ============================================

const generateRandomToken = () =>
  crypto.randomBytes(32).toString("hex");

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const normalizeEmail = (email) =>
  email.trim().toLowerCase();

const getPublicUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar,
  status: user.status,
  emailVerifiedAt: user.emailVerifiedAt,
  role:
    user.role && user.role.name
      ? {
          name: user.role.name,
          displayName: user.role.displayName,
        }
      : user.role,
});

const getTokenExpiry = (token) => {
  const decoded = verifyRefreshToken(token);

  return new Date(decoded.exp * 1000);
};

// ============================================
// Email Templates
// ============================================

const sendVerificationEmail = async (user, rawToken) => {
  const verificationUrl =
    `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;

  const firstName = escapeHtml(user.firstName);

  await sendEmail({
    to: user.email,
    subject: "Verify your martStore account",

    text: `
Hello ${user.firstName},

Verify your email using this link:

${verificationUrl}

This link expires in 24 hours.
    `,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Welcome to martStore</h2>

        <p>Hello ${firstName},</p>

        <p>Please verify your email address.</p>

        <a href="${verificationUrl}"
           style="display:inline-block;padding:12px 24px;background:#174C4F;color:white;text-decoration:none;border-radius:6px">
          Verify Email
        </a>

        <p>This link expires in 24 hours.</p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = async (user, rawToken) => {
  const resetUrl =
    `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;

  const firstName = escapeHtml(user.firstName);

  await sendEmail({
    to: user.email,
    subject: "Reset your martStore password",

    text: `
Hello ${user.firstName},

Reset your password using this link:

${resetUrl}

This link expires in 15 minutes.
    `,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Password Reset</h2>

        <p>Hello ${firstName},</p>

        <p>We received a request to reset your password.</p>

        <a href="${resetUrl}"
           style="display:inline-block;padding:12px 24px;background:#174C4F;color:white;text-decoration:none;border-radius:6px">
          Reset Password
        </a>

        <p>This link expires in 15 minutes.</p>
      </div>
    `,
  });
};

// ============================================
// Refresh Session Creation
// ============================================

const createRefreshSession = async ({
  userId,
  familyId,
  userAgent,
  ipAddress,
  mongoSession,
}) => {
  const sessionId = new mongoose.Types.ObjectId();

  const refreshToken = generateRefreshToken({
    userId,
    sessionId,
    familyId,
  });

  const sessionData = {
    _id: sessionId,
    user: userId,
    tokenHash: hashToken(refreshToken),
    familyId,
    expiresAt: getTokenExpiry(refreshToken),
    userAgent: userAgent || null,
    ipAddress: ipAddress || null,
    lastUsedAt: new Date(),
  };

  const created = await RefreshSession.create(
    [sessionData],
    mongoSession ? { session: mongoSession } : {}
  );

  return {
    refreshToken,
    session: created[0],
  };
};

// ============================================
// 1. Register
// ============================================

export const register = async ({
  firstName,
  lastName,
  email,
  phone,
  password,
}) => {
  const normalizedEmail = normalizeEmail(email);

  const customerRole = await Role.findOne({
    name: "customer",
    isActive: true,
  });

  if (!customerRole) {
    throw createError(
      "Customer role is not configured.",
      500
    );
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const rawToken = generateRandomToken();

  let user;

  try {
    user = await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      phone: phone || null,
      passwordHash,
      role: customerRole._id,
      status: "pending",
      emailVerificationTokenHash: hashToken(rawToken),
      emailVerificationExpiresAt: new Date(
        Date.now() + EMAIL_VERIFICATION_DURATION
      ),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "An account with this email already exists.",
        409
      );
    }

    throw error;
  }

  try {
    await sendVerificationEmail(user, rawToken);
  } catch (error) {
    logger.error(
      {
        userId: user._id.toString(),
        error: error.message,
      },
      "Registration verification email failed"
    );

    throw createError(
      "Account created, but verification email could not be sent. Request another verification email.",
      503
    );
  }

  return {
    message: "Account created. Please verify your email.",
    user: getPublicUser(user),
  };
};

// ============================================
// 2. Verify Email
// ============================================

export const verifyEmail = async (rawToken) => {
  if (
    typeof rawToken !== "string" ||
    !/^[a-f0-9]{64}$/i.test(rawToken)
  ) {
    throw createError("Invalid verification token.");
  }

  const tokenHash = hashToken(rawToken);

  const user = await User.findOneAndUpdate(
    {
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: {
        $gt: new Date(),
      },
      status: "pending",
      emailVerifiedAt: null,
      isDeleted: false,
    },
    {
      $set: {
        emailVerifiedAt: new Date(),
        status: "active",
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!user) {
    throw createError(
      "Verification link is invalid, expired, or account is not eligible.",
      400
    );
  }

  return {
    message: "Email verified successfully.",
  };
};

// ============================================
// 3. Resend Verification Email
// ============================================

export const resendVerificationEmail = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  const genericResponse = {
    message:
      "If the account requires verification, an email will be sent.",
  };

  const user = await User.findOne({
    email: normalizedEmail,
    status: "pending",
    emailVerifiedAt: null,
    isDeleted: false,
  });

  if (!user) {
    return genericResponse;
  }

  const rawToken = generateRandomToken();

  user.emailVerificationTokenHash = hashToken(rawToken);

  user.emailVerificationExpiresAt = new Date(
    Date.now() + EMAIL_VERIFICATION_DURATION
  );

  await user.save();

  try {
    await sendVerificationEmail(user, rawToken);
  } catch (error) {
    logger.error(
      {
        userId: user._id.toString(),
        error: error.message,
      },
      "Verification email resend failed"
    );

    throw createError(
      "Unable to send verification email.",
      503
    );
  }

  return genericResponse;
};

// ============================================
// 4. Login
// ============================================

export const login = async ({
  email,
  password,
  userAgent,
  ipAddress,
}) => {
  const normalizedEmail = normalizeEmail(email);

  const user = await User.findOne({
    email: normalizedEmail,
    isDeleted: false,
  })
    .select(
      "+passwordHash +failedLoginAttempts +lockUntil"
    )
    .populate({
      path: "role",
      match: {
        isActive: true,
      },
      select: "name displayName permissions",
      populate: {
        path: "permissions",
        match: {
          isActive: true,
        },
        select: "name module action",
      },
    });

  if (!user) {
    throw createError(
      "Invalid email or password.",
      401
    );
  }

  if (
    user.status !== "active" ||
    !user.role
  ) {
    throw createError(
      "Invalid email or password.",
      401
    );
  }

  if (
    user.lockUntil &&
    user.lockUntil > new Date()
  ) {
    throw createError(
      "Account temporarily locked. Please try again later.",
      423
    );
  }

  const passwordIsValid = await argon2.verify(
    user.passwordHash,
    password
  );

  if (!passwordIsValid) {
    // Atomic increment prevents lost updates
    // when multiple login requests happen together.

    const now = new Date();

    await User.updateOne(
      {
        _id: user._id,
      },
      [
        {
          $set: {
            failedLoginAttempts: {
              $add: [
                {
                  $ifNull: [
                    "$failedLoginAttempts",
                    0,
                  ],
                },
                1,
              ],
            },
          },
        },
        {
          $set: {
            lockUntil: {
              $cond: [
                {
                  $gte: [
                    "$failedLoginAttempts",
                    MAX_LOGIN_ATTEMPTS,
                  ],
                },
                new Date(
                  now.getTime() + LOGIN_LOCK_DURATION
                ),
                "$lockUntil",
              ],
            },
          },
        },
      ]
    );

    throw createError(
      "Invalid email or password.",
      401
    );
  }

  // Reset failed attempts after successful authentication.
  await User.updateOne(
    {
      _id: user._id,
      status: "active",
    },
    {
      $set: {
        failedLoginAttempts: 0,
        lockUntil: null,
        lastLoginAt: new Date(),
      },
    }
  );

  const { refreshToken } = await createRefreshSession({
    userId: user._id,
    familyId: generateFamilyId(),
    userAgent,
    ipAddress,
  });

  return {
    user: getPublicUser(user),
    accessToken: generateAccessToken(user._id),
    refreshToken,
  };
};

// ============================================
// 5. Refresh Session
// ============================================

export const refreshSession = async (rawToken) => {
  if (
    typeof rawToken !== "string" ||
    !rawToken
  ) {
    throw createError(
      "Refresh token is required.",
      401
    );
  }

  let decoded;

  try {
    decoded = verifyRefreshToken(rawToken);
  } catch {
    throw createError(
      "Invalid or expired refresh token.",
      401
    );
  }

  if (
    !mongoose.isValidObjectId(decoded.sid) ||
    !mongoose.isValidObjectId(decoded.sub)
  ) {
    throw createError(
      "Invalid refresh token.",
      401
    );
  }

  const currentTokenHash = hashToken(rawToken);

  const mongoSession = await mongoose.startSession();

  let outcome = null;

  try {
    await mongoSession.withTransaction(async () => {
      const currentSession = await RefreshSession.findOne({
        _id: decoded.sid,
        user: decoded.sub,
      })
        .select("+tokenHash")
        .session(mongoSession);

      if (!currentSession) {
        outcome = "invalid";
        return;
      }

      // Reuse of an already revoked token:
      // revoke the entire token family.
      if (currentSession.revokedAt) {
        await RefreshSession.updateMany(
          {
            familyId: currentSession.familyId,
            revokedAt: null,
          },
          {
            $set: {
              revokedAt: new Date(),
              revocationReason: "token_reuse",
            },
          },
          {
            session: mongoSession,
          }
        );

        outcome = "reuse";
        return;
      }

      if (
        currentSession.expiresAt <= new Date() ||
        currentSession.tokenHash !== currentTokenHash
      ) {
        outcome = "invalid";
        return;
      }

      const user = await User.findOne({
        _id: decoded.sub,
        status: "active",
        isDeleted: false,
      }).session(mongoSession);

      if (!user) {
        await RefreshSession.updateMany(
          {
            familyId: currentSession.familyId,
            revokedAt: null,
          },
          {
            $set: {
              revokedAt: new Date(),
              revocationReason: "account_blocked",
            },
          },
          {
            session: mongoSession,
          }
        );

        outcome = "inactive";
        return;
      }

      const newSessionId = new mongoose.Types.ObjectId();

      const newRefreshToken = generateRefreshToken({
        userId: user._id,
        sessionId: newSessionId,
        familyId: currentSession.familyId,
      });

      const replacementSession = {
        _id: newSessionId,
        user: user._id,
        tokenHash: hashToken(newRefreshToken),
        familyId: currentSession.familyId,
        expiresAt: getTokenExpiry(newRefreshToken),
        userAgent: currentSession.userAgent,
        ipAddress: currentSession.ipAddress,
        lastUsedAt: new Date(),
      };

      const updateResult = await RefreshSession.updateOne(
        {
          _id: currentSession._id,
          tokenHash: currentTokenHash,
          revokedAt: null,
          expiresAt: {
            $gt: new Date(),
          },
        },
        {
          $set: {
            revokedAt: new Date(),
            revocationReason: "token_rotation",
            replacedBySession: newSessionId,
            lastUsedAt: new Date(),
          },
        },
        {
          session: mongoSession,
        }
      );

      if (updateResult.modifiedCount !== 1) {
        outcome = "invalid";
        return;
      }

      await RefreshSession.create(
        [replacementSession],
        {
          session: mongoSession,
        }
      );

      outcome = {
        userId: user._id,
        refreshToken: newRefreshToken,
      };
    });
  } finally {
    await mongoSession.endSession();
  }

  if (outcome === "reuse") {
    throw createError(
      "Refresh token reuse detected. Please log in again.",
      401
    );
  }

  if (outcome === "inactive") {
    throw createError(
      "Account is not active.",
      403
    );
  }

  if (!outcome || typeof outcome === "string") {
    throw createError(
      "Refresh session is invalid or expired.",
      401
    );
  }

  return {
    accessToken: generateAccessToken(outcome.userId),
    refreshToken: outcome.refreshToken,
  };
};


export const logout = async (rawToken) => {
  if (!rawToken) {
    return {
      message: "Logged out successfully.",
    };
  }

  let decoded;

  try {
    decoded = verifyRefreshToken(rawToken);
  } catch {
    return {
      message: "Logged out successfully.",
    };
  }

  await RefreshSession.updateOne(
    {
      _id: decoded.sid,
      user: decoded.sub,
      tokenHash: hashToken(rawToken),
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
        revocationReason: "logout",
      },
    }
  );

  return {
    message: "Logged out successfully.",
  };
};



export const logoutAll = async (userId) => {
  await RefreshSession.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
        revocationReason: "logout_all",
      },
    }
  );

  return {
    message: "All sessions have been logged out.",
  };
};



export const forgotPassword = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  const genericResponse = {
    message:
      "If an eligible account exists, a reset email will be sent.",
  };

  const user = await User.findOne({
    email: normalizedEmail,
    status: "active",
    isDeleted: false,
  });

  if (!user) {
    return genericResponse;
  }

  const rawToken = generateRandomToken();

  user.passwordResetTokenHash = hashToken(rawToken);

  user.passwordResetExpiresAt = new Date(
    Date.now() + PASSWORD_RESET_DURATION
  );

  await user.save();

  try {
    await sendPasswordResetEmail(user, rawToken);
  } catch (error) {
    logger.error(
      {
        userId: user._id.toString(),
        error: error.message,
      },
      "Password reset email delivery failed"
    );

    throw createError(
      "Unable to send password reset email.",
      503
    );
  }

  return genericResponse;
};


export const resetPassword = async ({
  token,
  newPassword,
}) => {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(token)
  ) {
    throw createError(
      "Invalid password reset token."
    );
  }

  const tokenHash = hashToken(token);

  const passwordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
  });

  const mongoSession = await mongoose.startSession();

  let updated = false;

  try {
    await mongoSession.withTransaction(async () => {
      const user = await User.findOneAndUpdate(
        {
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: {
            $gt: new Date(),
          },
          isDeleted: false,
          status: "active",
        },
        {
          $set: {
            passwordHash,
            passwordChangedAt: new Date(),
            passwordResetTokenHash: null,
            passwordResetExpiresAt: null,
            failedLoginAttempts: 0,
            lockUntil: null,
          },
        },
        {
          session: mongoSession,
          returnDocument: "after",
        }
      );

      if (!user) {
        return;
      }

      await RefreshSession.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        {
          $set: {
            revokedAt: new Date(),
            revocationReason: "password_changed",
          },
        },
        {
          session: mongoSession,
        }
      );

      updated = true;
    });
  } finally {
    await mongoSession.endSession();
  }

  if (!updated) {
    throw createError(
      "Password reset link is invalid or expired.",
      400
    );
  }

  return {
    message:
      "Password has been reset successfully. Please log in again.",
  };
};



export const changePassword = async ({
  userId,
  currentPassword,
  newPassword,
}) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
    isDeleted: false,
  }).select("+passwordHash");

  if (!user) {
    throw createError(
      "Account not found or inactive.",
      404
    );
  }

  const passwordIsValid = await argon2.verify(
    user.passwordHash,
    currentPassword
  );

  if (!passwordIsValid) {
    throw createError(
      "Current password is incorrect.",
      401
    );
  }

  const passwordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
  });

  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const updateResult = await User.updateOne(
        {
          _id: userId,
          status: "active",
          isDeleted: false,
        },
        {
          $set: {
            passwordHash,
            passwordChangedAt: new Date(),
          },
        },
        {
          session: mongoSession,
        }
      );

      if (updateResult.modifiedCount !== 1) {
        throw createError(
          "Unable to update password.",
          409
        );
      }

      await RefreshSession.updateMany(
        {
          user: userId,
          revokedAt: null,
        },
        {
          $set: {
            revokedAt: new Date(),
            revocationReason: "password_changed",
          },
        },
        {
          session: mongoSession,
        }
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return {
    message:
      "Password changed successfully. Please log in again.",
  };
};