import crypto from "node:crypto";

import { env } from "../config/env.js";

const CSRF_COOKIE_NAME = "martstore_csrf";
const CSRF_TOKEN_LENGTH = 32;

/*
|--------------------------------------------------------------------------
| CSRF Cookie Options
|--------------------------------------------------------------------------
*/

const getCsrfCookieOptions = () => ({
  httpOnly: false,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  signed: true,
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

/*
|--------------------------------------------------------------------------
| Set CSRF Cookie
|--------------------------------------------------------------------------
*/

export const setCsrfCookie = (res) => {
  const csrfToken = crypto
    .randomBytes(CSRF_TOKEN_LENGTH)
    .toString("hex");

  res.cookie(
    CSRF_COOKIE_NAME,
    csrfToken,
    getCsrfCookieOptions()
  );

  return csrfToken;
};

/*
|--------------------------------------------------------------------------
| Clear CSRF Cookie
|--------------------------------------------------------------------------
*/

export const clearCsrfCookie = (res) => {
  const options = getCsrfCookieOptions();

  delete options.maxAge;

  res.clearCookie(
    CSRF_COOKIE_NAME,
    options
  );
};

/*
|--------------------------------------------------------------------------
| Trusted Origin Validation
|--------------------------------------------------------------------------
*/

const isTrustedOrigin = (req) => {
  const requestOrigin = req.get("Origin");

  if (!requestOrigin) {
    return false;
  }

  try {
    const trustedOrigin = new URL(env.CLIENT_URL).origin;
    const receivedOrigin = new URL(requestOrigin).origin;

    return receivedOrigin === trustedOrigin;
  } catch {
    return false;
  }
};

/*
|--------------------------------------------------------------------------
| CSRF Token Validation
|--------------------------------------------------------------------------
*/

const isValidCsrfToken = (cookieToken, headerToken) => {
  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string"
  ) {
    return false;
  }

  const tokenRegex = /^[a-f0-9]{64}$/i;

  if (
    !tokenRegex.test(cookieToken) ||
    !tokenRegex.test(headerToken)
  ) {
    return false;
  }

  const cookieBuffer = Buffer.from(cookieToken, "hex");
  const headerBuffer = Buffer.from(headerToken, "hex");

  if (cookieBuffer.length !== headerBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    cookieBuffer,
    headerBuffer
  );
};

/*
|--------------------------------------------------------------------------
| Require CSRF Protection
|--------------------------------------------------------------------------
*/

export const requireCsrf = (req, res, next) => {
  if (!isTrustedOrigin(req)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed.",
    });
  }

  const cookieToken =
    req.signedCookies?.[CSRF_COOKIE_NAME];

  const headerToken =
    req.get("X-CSRF-Token");

  if (
    !isValidCsrfToken(cookieToken, headerToken)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid or missing CSRF token.",
    });
  }

  next();
};