import * as authService from "../services/auth.service.js";

import { env } from "../config/env.js";

import {
  setCsrfCookie,
  clearCsrfCookie,
} from "../middlewares/csrf.middleware.js";

// ============================================
// Cookie Configuration
// ============================================

const REFRESH_COOKIE_NAME = "martstore_refresh";

const getRefreshCookieOptions = () => ({
  httpOnly: true,

  secure: env.NODE_ENV === "production",

  sameSite:
    env.NODE_ENV === "production"
      ? "none"
      : "lax",

  path: "/api/auth",
});

const setRefreshCookie = (res, refreshToken) => {
  const payload = refreshToken.split(".")[1];

  const decodedPayload = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8")
  );

  const maxAge = Math.max(
    0,
    decodedPayload.exp * 1000 - Date.now()
  );

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(
    REFRESH_COOKIE_NAME,
    getRefreshCookieOptions()
  );
};

// ============================================
// Helpers
// ============================================

const getRequestMetadata = (req) => ({
  userAgent: req.get("user-agent") || null,
  ipAddress: req.ip || null,
});

const getUserId = (req) =>
  req.user?.id || req.user?._id;

const clearAuthenticationCookies = (res) => {
  clearRefreshCookie(res);
  clearCsrfCookie(res);
};

// ============================================
// 1. Register
// ============================================

export const register = async (req, res, next) => {
  try {
    const result = await authService.register({
      ...req.body,
    });

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 2. Verify Email
// ============================================

export const verifyEmail = async (req, res, next) => {
  try {
    const result = await authService.verifyEmail(
      req.body.token
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 3. Resend Verification Email
// ============================================

export const resendVerificationEmail = async (
  req,
  res,
  next
) => {
  try {
    const result =
      await authService.resendVerificationEmail(
        req.body.email
      );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 4. Login
// ============================================

export const login = async (req, res, next) => {
  try {
    const result = await authService.login({
      email: req.body.email,
      password: req.body.password,
      ...getRequestMetadata(req),
    });

    setRefreshCookie(res, result.refreshToken);

    const csrfToken = setCsrfCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 5. Refresh Access Token
// ============================================

export const refresh = async (req, res, next) => {
  try {
    const refreshToken =
      req.cookies[REFRESH_COOKIE_NAME];

    const result = await authService.refreshSession(
      refreshToken
    );

    setRefreshCookie(res, result.refreshToken);

    // Rotate the CSRF token with the session.
    const csrfToken = setCsrfCookie(res);

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully.",
      data: {
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  } catch (error) {
    clearAuthenticationCookies(res);
    next(error);
  }
};

// ============================================
// 6. Logout
// ============================================

export const logout = async (req, res, next) => {
  try {
    const refreshToken =
      req.cookies[REFRESH_COOKIE_NAME];

    const result = await authService.logout(
      refreshToken
    );

    clearAuthenticationCookies(res);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 7. Logout All Devices
// ============================================

export const logoutAll = async (req, res, next) => {
  try {
    const userId = getUserId(req);

    const result = await authService.logoutAll(
      userId
    );

    clearAuthenticationCookies(res);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 8. Forgot Password
// ============================================

export const forgotPassword = async (
  req,
  res,
  next
) => {
  try {
    const result = await authService.forgotPassword(
      req.body.email
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 9. Reset Password
// ============================================

export const resetPassword = async (
  req,
  res,
  next
) => {
  try {
    const result = await authService.resetPassword({
      token: req.body.token,
      newPassword: req.body.newPassword,
    });

    clearAuthenticationCookies(res);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 10. Change Password
// ============================================

export const changePassword = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req);

    const result = await authService.changePassword({
      userId,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });

    clearAuthenticationCookies(res);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};