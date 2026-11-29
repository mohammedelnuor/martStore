import mongoose from "mongoose";

const { Schema, model } = mongoose;

const refreshSessionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    familyId: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    replacedBySession: {
      type: Schema.Types.ObjectId,
      ref: "RefreshSession",
      default: null,
    },

    revocationReason: {
      type: String,
      enum: [
        "logout",
        "logout_all",
        "token_rotation",
        "token_reuse",
        "password_changed",
        "account_blocked",
        "admin_action",
      ],
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
      maxlength: 500,
    },

    ipAddress: {
      type: String,
      default: null,
      maxlength: 100,
    },

    lastUsedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/*
|--------------------------------------------------------------------------
| Indexes
|--------------------------------------------------------------------------
*/

// Find active sessions belonging to a user.
refreshSessionSchema.index({
  user: 1,
  revokedAt: 1,
  expiresAt: 1,
});

// Find all sessions belonging to a token family.
refreshSessionSchema.index({
  familyId: 1,
});

const RefreshSession = model(
  "RefreshSession",
  refreshSessionSchema
);

export default RefreshSession;