import { Router } from "express";

import * as authController from "../controllers/auth.controller.js";

import validate from "../middlewares/validate.js";

import {
  protect,
} from "../middlewares/auth.middleware.js";

import {
  requireCsrf,
  setCsrfCookie,
} from "../middlewares/csrf.middleware.js";

import {
  loginLimiter,
  registerLimiter,
  verificationLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
  refreshLimiter,
} from "../middlewares/auth.rate-limit.js";

import {
  registerSchema,
  loginSchema,
  emailOnlySchema,
  verifyEmailSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "../validators/auth.validator.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Registration
|--------------------------------------------------------------------------
*/

router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  authController.register
);

/*
|--------------------------------------------------------------------------
| Email Verification
|--------------------------------------------------------------------------
*/

router.post(
  "/verify-email",
  verificationLimiter,
  validate(verifyEmailSchema),
  authController.verifyEmail
);

router.post(
  "/resend-verification",
  verificationLimiter,
  validate(emailOnlySchema),
  authController.resendVerificationEmail
);

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  authController.login
);

/*
|--------------------------------------------------------------------------
| CSRF Token Recovery
|--------------------------------------------------------------------------
| Allows the frontend to recover its CSRF token after page reload.
*/

router.get("/csrf-token", (req, res) => {
  res.set("Cache-Control", "no-store");

  let csrfToken = req.signedCookies?.martstore_csrf;

  const isValidToken =
    typeof csrfToken === "string" &&
    /^[a-f0-9]{64}$/i.test(csrfToken);

  if (!isValidToken) {
    csrfToken = setCsrfCookie(res);
  }

  return res.status(200).json({
    success: true,
    csrfToken,
  });
});

/*
|--------------------------------------------------------------------------
| Refresh Token
|--------------------------------------------------------------------------
*/

router.post(
  "/refresh",
  refreshLimiter,
  requireCsrf,
  authController.refresh
);

/*
|--------------------------------------------------------------------------
| Logout
|--------------------------------------------------------------------------
*/

router.post(
  "/logout",
  requireCsrf,
  authController.logout
);

/*
|--------------------------------------------------------------------------
| Password Recovery
|--------------------------------------------------------------------------
*/

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate(emailOnlySchema),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

/*
|--------------------------------------------------------------------------
| Logout All Sessions
|--------------------------------------------------------------------------
*/

router.post(
  "/logout-all",
  protect,
  authController.logoutAll
);

/*
|--------------------------------------------------------------------------
| Change Password
|--------------------------------------------------------------------------
*/

router.post(
  "/change-password",
  protect,
  validate(changePasswordSchema),
  authController.changePassword
);

export default router;