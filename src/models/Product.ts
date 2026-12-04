import mongoose, { Schema, type Document, type Model } from "mongoose";
import { computeStockStatus } from "@/lib/utils";
import type { StockStatus } from "@/types";

export interface IProduct extends Document {
  name: string;
  sku: string;
  description?: string;
  imageUrl?: string;
  category: mongoose.Types.ObjectId;
  supplier: mongoose.Types.ObjectId;
  price: number;
  costPrice: number;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  unit: string;
  status: StockStatus;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    supplier: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: [true, "Supplier is required"],
    },
    price: {
      type: Number,
      required: [true, "Selling price is required"],
      min: [0, "Price cannot be negative"],
    },
    costPrice: {
      type: Number,
      required: [true, "Cost price is required"],
      min: [0, "Cost price cannot be negative"],
    },
    currentStock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    minStockLevel: {
      type: Number,
      required: true,
      min: [0, "Minimum stock level cannot be negative"],
      default: 10,
    },
    safetyStock: {
      type: Number,
      required: true,
      min: [0, "Safety stock cannot be negative"],
      default: 10,
    },
    unit: {
      type: String,
      trim: true,
      default: "units",
    },
    status: {
      type: String,
      enum: ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"],
      default: "IN_STOCK",
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

ProductSchema.pre("save", function () {
  this.status = computeStockStatus(this.currentStock, this.minStockLevel);
});

ProductSchema.index({ name: "text", sku: "text" });
ProductSchema.index({ category: 1, status: 1 });
ProductSchema.index({ supplier: 1 });
ProductSchema.index({ status: 1, currentStock: 1 });

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
