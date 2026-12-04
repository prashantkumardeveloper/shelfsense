import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { UserRole } from "@/types";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  businessName: string;
  currency: string;
  businessAddress?: string;
  defaultLowStockThreshold: number;
  notificationPreferences: {
    lowStockAlerts: boolean;
    outOfStockAlerts: boolean;
    criticalRestockAlerts: boolean;
    weeklyDigest: boolean;
  };
  resetToken?: string | null;
  resetTokenExpiry?: Date | null;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
      select: false,
    },
    role: {
      type: String,
      enum: ["admin", "manager", "staff"],
      default: "admin",
    },
    businessName: {
      type: String,
      trim: true,
      default: "ShelfSense Retail Co.",
      maxlength: 120,
    },
    currency: {
      type: String,
      default: "USD",
      enum: ["USD", "EUR", "GBP", "INR", "CAD", "AUD"],
    },
    businessAddress: {
      type: String,
      trim: true,
      default: "",
    },
    defaultLowStockThreshold: {
      type: Number,
      default: 15,
      min: 1,
    },
    notificationPreferences: {
      lowStockAlerts: { type: Boolean, default: true },
      outOfStockAlerts: { type: Boolean, default: true },
      criticalRestockAlerts: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
    },
    resetToken: { type: String, default: null, select: false },
    resetTokenExpiry: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1 });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
