import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import { env } from "../config/env.js";

const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "martstore-api";
const JWT_AUDIENCE = "martstore-client";

/**
 * Generate Access Token
 */
export const generateAccessToken = (userId) => {
  return jwt.sign(
    {
      type: "access",
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      subject: userId.toString(),
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
};

/**
 * Generate Refresh Token
 */
export const generateRefreshToken = ({
  userId,
  sessionId,
  familyId,
}) => {
  return jwt.sign(
    {
      type: "refresh",
      sid: sessionId.toString(),
      fid: familyId,
    },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      subject: userId.toString(),
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      jwtid: crypto.randomUUID(),
    }
  );
};

/**
 * Verify Access Token
 */
export const verifyAccessToken = (token) => {
  const decoded = jwt.verify(
    token,
    env.JWT_ACCESS_SECRET,
    {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );

  if (
    typeof decoded === "string" ||
    decoded.type !== "access"
  ) {
    throw new Error("Invalid access token");
  }

  return decoded;
};

/**
 * Verify Refresh Token
 */
export const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(
    token,
    env.JWT_REFRESH_SECRET,
    {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );

  if (
    typeof decoded === "string" ||
    decoded.type !== "refresh" ||
    !decoded.sid ||
    !decoded.fid
  ) {
    throw new Error("Invalid refresh token");
  }

  return decoded;
};

/**
 * Hash Refresh Token using SHA-256
 */
export const hashToken = (token) => {
  if (typeof token !== "string" || !token) {
    throw new TypeError("A valid token is required");
  }

  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

/**
 * Generate a unique session family ID
 */
export const generateFamilyId = () => {
  return crypto.randomUUID();
};