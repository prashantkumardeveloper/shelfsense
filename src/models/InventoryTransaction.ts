import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IInventoryTransaction extends Document {
  product: mongoose.Types.ObjectId;
  supplier?: mongoose.Types.ObjectId | null;
  type: "INBOUND" | "OUTBOUND" | "ADJUSTMENT";
  quantityChange: number;
  previousStock: number;
  newStock: number;
  unitCost?: number;
  reference?: string;
  notes?: string;
  performedBy?: mongoose.Types.ObjectId;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    supplier: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      default: null,
    },
    type: {
      type: String,
      enum: ["INBOUND", "OUTBOUND", "ADJUSTMENT"],
      required: true,
    },
    quantityChange: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
    },
    newStock: {
      type: Number,
      required: true,
      min: 0,
    },
    unitCost: {
      type: Number,
      min: 0,
    },
    reference: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    performedBy: {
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

InventoryTransactionSchema.index({ product: 1, createdAt: -1 });
InventoryTransactionSchema.index({ supplier: 1, createdAt: -1 });
InventoryTransactionSchema.index({ type: 1, createdAt: -1 });

export const InventoryTransaction: Model<IInventoryTransaction> =
  mongoose.models.InventoryTransaction ||
  mongoose.model<IInventoryTransaction>(
    "InventoryTransaction",
    InventoryTransactionSchema
  );
