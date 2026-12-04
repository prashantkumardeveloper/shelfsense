import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface INotification extends Document {
  user?: mongoose.Types.ObjectId | null;
  title: string;
  message: string;
  type: "LOW_STOCK" | "OUT_OF_STOCK" | "RESTOCK" | "SYSTEM" | "SALE";
  severity: "info" | "warning" | "critical";
  read: boolean;
  relatedProductId?: mongoose.Types.ObjectId;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    type: {
      type: String,
      enum: ["LOW_STOCK", "OUT_OF_STOCK", "RESTOCK", "SYSTEM", "SALE"],
      default: "SYSTEM",
    },
    severity: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "info",
    },
    read: {
      type: Boolean,
      default: false,
    },
    relatedProductId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

NotificationSchema.index({ read: 1, createdAt: -1 });
NotificationSchema.index({ type: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
