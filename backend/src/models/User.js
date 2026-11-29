import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
   
    // Personal Information
   

    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      trim: true,
      default: null,
      maxlength: 25,
    },

    avatar: {
      type: String,
      default: null,
    },

   
    // Authentication
    

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    passwordChangedAt: {
      type: Date,
      default: null,
      select: false,
    },

    failedLoginAttempts: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },

    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

   
    // Role & Account Status
    

    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "active",
        "blocked",
        "suspended",
      ],
      default: "pending",
    },

   
    // Email Verification
   

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    emailVerificationTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    emailVerificationExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },

    
    // Password Reset
   

    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },

    
    // Account Deletion
    

    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },

    deletedAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);


// Database Indexes


userSchema.index({
  role: 1,
  status: 1,
});

userSchema.index({
  status: 1,
});

userSchema.index({
  isDeleted: 1,
});


const User = mongoose.model("User", userSchema);

export default User;