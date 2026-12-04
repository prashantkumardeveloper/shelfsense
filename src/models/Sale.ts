import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISale extends Document {
  product: mongoose.Types.ObjectId;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  channel: "in_store" | "online" | "wholesale";
  customerName?: string;
  soldAt: Date;
  notes?: string;
  recordedBy?: mongoose.Types.ObjectId;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SaleSchema = new Schema<ISale>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Sale quantity must be at least 1"],
    },
    unitPrice: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0, "Unit price cannot be negative"],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"],
    },
    channel: {
      type: String,
      enum: ["in_store", "online", "wholesale"],
      default: "in_store",
    },
    customerName: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    soldAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

SaleSchema.index({ product: 1, soldAt: -1 });
SaleSchema.index({ soldAt: -1 });
SaleSchema.index({ channel: 1, soldAt: -1 });

export const Sale: Model<ISale> =
  mongoose.models.Sale || mongoose.model<ISale>("Sale", SaleSchema);
