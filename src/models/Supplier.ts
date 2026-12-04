import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISupplier extends Document {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address?: string;
  leadTimeDays: number;
  rating: number;
  notes?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    name: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    contactName: {
      type: String,
      required: [true, "Contact person is required"],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, "Supplier email is required"],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Valid supplier email is required"],
    },
    phone: {
      type: String,
      required: [true, "Supplier phone is required"],
      trim: true,
      maxlength: 40,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    leadTimeDays: {
      type: Number,
      required: true,
      min: [1, "Lead time must be at least 1 day"],
      max: [180, "Lead time cannot exceed 180 days"],
      default: 5,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 4.5,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

SupplierSchema.index({ name: 1 });
SupplierSchema.index({ email: 1 });

export const Supplier: Model<ISupplier> =
  mongoose.models.Supplier ||
  mongoose.model<ISupplier>("Supplier", SupplierSchema);
