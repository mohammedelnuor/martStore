import User from "../models/User.js";

import { verifyAccessToken } from "../utils/auth.utils.js";
export const protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    let decoded;

    try {
      decoded = verifyAccessToken(accessToken);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
      });
    }

    if (!decoded.sub || !decoded.iat) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token.",
      });
    }

    const user = await User.findOne({
      _id: decoded.sub,
      status: "active",
      isDeleted: false,
    })
      .select("+passwordChangedAt")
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

    if (!user || !user.role) {
      return res.status(401).json({
        success: false,
        message: "Account is not authorized.",
      });
    }

    if (
      user.passwordChangedAt &&
      Math.floor(
        user.passwordChangedAt.getTime() / 1000
      ) >= decoded.iat
    ) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again.",
      });
    }

    const permissions = user.role.permissions.map(
      (permission) => permission.name
    );

    req.user = {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      status: user.status,

      role: {
        id: user.role._id.toString(),
        name: user.role.name,
        displayName: user.role.displayName,
      },

      permissions,
    };

    next();
  } catch (error) {
    next(error);
  }
};



export const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (requiredPermissions.length === 0) {
      return next();
    }

    const userPermissions = req.user.permissions || [];

    const isSuperAdmin =
      req.user.role?.name === "super_admin";

    if (
      isSuperAdmin ||
      requiredPermissions.every((permission) =>
        userPermissions.includes(permission)
      )
    ) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "You do not have permission to perform this action.",
    });
  };
};


export const allowRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role?.name)) {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    next();
  };
};