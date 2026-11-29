import mongoose from "mongoose";
import argon2 from "argon2";
import { z } from "zod";

import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { connectDatabase } from "../config/database.js";

import User from "../models/User.js";
import Role from "../models/Role.js";

const adminSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

const createSuperAdmin = async () => {
  try {
    logger.info("Starting Super Admin creation...");

    // Validate environment variables
    const validation = adminSchema.safeParse({
      firstName: process.env.SUPER_ADMIN_FIRST_NAME,
      lastName: process.env.SUPER_ADMIN_LAST_NAME,
      email: process.env.SUPER_ADMIN_EMAIL,
      password: process.env.SUPER_ADMIN_PASSWORD,
    });

    if (!validation.success) {
      throw new Error(
        "Invalid Super Admin configuration. Check the SUPER_ADMIN environment variables."
      );
    }

    const adminData = validation.data;

    adminData.email = adminData.email.toLowerCase();

    // Connect to database
    await connectDatabase();

    // Prevent duplicate account creation
    const existingUser = await User.findOne({
      email: adminData.email,
    });

    if (existingUser) {
      throw new Error(
        "An account with this email already exists. No changes were made."
      );
    }

    // Find Super Admin role
    const superAdminRole = await Role.findOne({
      name: "super_admin",
      isActive: true,
      isSystem: true,
    });

    if (!superAdminRole) {
      throw new Error(
        "Super Admin role not found. Run the access control seed first."
      );
    }

    // Hash password using Argon2id
    const passwordHash = await argon2.hash(
      adminData.password,
      {
        type: argon2.argon2id,
      }
    );

    // Create Super Admin account
    const superAdmin = await User.create({
      firstName: adminData.firstName,
      lastName: adminData.lastName,
      email: adminData.email,
      passwordHash,
      role: superAdminRole._id,
      status: "active",
      emailVerifiedAt: new Date(),
    });

    logger.info(
      {
        userId: superAdmin._id.toString(),
        email: superAdmin.email,
        role: "super_admin",
      },
      "Super Admin account created successfully"
    );
  } catch (error) {
    logger.error(
      {
        error: error.message,
      },
      "Super Admin creation failed"
    );

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("MongoDB connection closed");
    }
  }
};

createSuperAdmin();