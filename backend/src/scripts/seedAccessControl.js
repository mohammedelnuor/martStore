import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";
import { logger } from "../config/logger.js";

import Permission from "../models/Permission.js";
import Role from "../models/Role.js";

import { PERMISSIONS } from "../constants/permissions.js";
import { ROLES } from "../constants/roles.js";

const seedAccessControl = async () => {
  try {
    logger.info("Starting access control seeding...");

    // Connect to MongoDB
    await connectDatabase();

    // =====================================
    // 1. Seed Permissions
    // =====================================

    const permissionMap = new Map();

    for (const permissionData of PERMISSIONS) {
      const permission = await Permission.findOneAndUpdate(
        {
          name: permissionData.name,
        },
        {
          $set: {
            module: permissionData.module,
            action: permissionData.action,
            description: permissionData.description,
            isActive: true,
          },
          $setOnInsert: {
            name: permissionData.name,
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
        }
      );

      permissionMap.set(
        permissionData.name,
        permission._id
      );
    }

    logger.info(
      `${permissionMap.size} permissions processed successfully`
    );

    // =====================================
    // 2. Seed Roles
    // =====================================

    for (const roleData of ROLES) {
      let rolePermissions;

      if (roleData.permissions === "*") {
        rolePermissions = [...permissionMap.values()];
      } else {
        rolePermissions = roleData.permissions.map(
          (permissionName) => {
            const permissionId = permissionMap.get(
              permissionName
            );

            if (!permissionId) {
              throw new Error(
                `Permission not found: ${permissionName}`
              );
            }

            return permissionId;
          }
        );
      }

      await Role.findOneAndUpdate(
        {
          name: roleData.name,
        },
        {
          $set: {
            displayName: roleData.displayName,
            description: roleData.description,
            isSystem: roleData.isSystem,
            isActive: true,
          },
          $setOnInsert: {
            name: roleData.name,
          },
          $addToSet: {
            permissions: {
              $each: rolePermissions,
            },
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
        }
      );
    }

    logger.info(
      `${ROLES.length} roles processed successfully`
    );

    logger.info(
      "Access control seeding completed successfully"
    );
  } catch (error) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Access control seeding failed"
    );

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("MongoDB connection closed");
    }
  }
};

seedAccessControl();