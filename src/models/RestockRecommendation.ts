import mongoose, { Schema, type Document, type Model } from "mongoose";
import type {
  ForecastAlgorithm,
  RestockPriority,
  RestockStatus,
} from "@/types";

export interface IRestockRecommendation extends Document {
  product: mongoose.Types.ObjectId;
  currentStock: number;
  predicted7DayDemand: number;
  predicted30DayDemand: number;
  avgDailyDemand: number;
  safetyStock: number;
  reorderPoint: number;
  recommendedRestockQty: number;
  suggestedRestockDate: Date;
  priority: RestockPriority;
  status: RestockStatus;
  explanation: string;
  algorithmUsed: ForecastAlgorithm;
  confidenceScore: number;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RestockRecommendationSchema = new Schema<IRestockRecommendation>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      unique: true,
    },
    currentStock: { type: Number, required: true, min: 0 },
    predicted7DayDemand: { type: Number, required: true, min: 0 },
    predicted30DayDemand: { type: Number, required: true, min: 0 },
    avgDailyDemand: { type: Number, required: true, min: 0 },
    safetyStock: { type: Number, required: true, min: 0 },
    reorderPoint: { type: Number, required: true, min: 0 },
    recommendedRestockQty: { type: Number, required: true, min: 0 },
    suggestedRestockDate: { type: Date, required: true },
    priority: {
      type: String,
      enum: ["Critical", "High", "Medium", "Low"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "ordered", "dismissed", "completed"],
      default: "pending",
    },
    explanation: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    algorithmUsed: {
      type: String,
      enum: [
        "exponential_smoothing",
        "weighted_moving_average",
        "simple_moving_average",
        "ensemble",
      ],
      default: "ensemble",
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 80,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

RestockRecommendationSchema.index({ priority: 1, status: 1 });

export const RestockRecommendation: Model<IRestockRecommendation> =
  mongoose.models.RestockRecommendation ||
  mongoose.model<IRestockRecommendation>(
    "RestockRecommendation",
    RestockRecommendationSchema
  );
