import * as permissionService from "../services/permission.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

// إنشاء صلاحية
export const createPermission = asyncHandler(
  async (req, res) => {
    const permission = await permissionService.createPermission(
      req.body,
      req.user
    );

    res.status(201).json({
      success: true,
      message: "Permission created successfully.",
      data: {
        permission,
      },
    });
  }
);

// عرض جميع الصلاحيات
export const getPermissions = asyncHandler(
  async (req, res) => {
    const result = await permissionService.getPermissions(
      req.query,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Permissions retrieved successfully.",
      data: result,
    });
  }
);

// عرض صلاحية محددة
export const getPermissionById = asyncHandler(
  async (req, res) => {
    const permission = await permissionService.getPermissionById(
      req.params.permissionId,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Permission retrieved successfully.",
      data: {
        permission,
      },
    });
  }
);

// تحديث صلاحية
export const updatePermission = asyncHandler(
  async (req, res) => {
    const permission = await permissionService.updatePermission(
      req.params.permissionId,
      req.body,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Permission updated successfully.",
      data: {
        permission,
      },
    });
  }
);