import type {
  ForecastAlgorithm,
  RestockPriority,
  RestockRecommendationDTO,
} from "@/types";
import { generateProductForecast, type DailySaleInput } from "./forecasting";

export interface RestockEngineInput {
  productId: string;
  productName: string;
  sku: string;
  categoryName?: string;
  supplierName?: string;
  supplierLeadTimeDays: number;
  costPrice: number;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  sales: DailySaleInput[];
  algorithm?: ForecastAlgorithm;
  referenceDate?: Date;
}

/**
 * Extensible AI Advisor interface so an external LLM or cloud forecasting API
 * (e.g. Gemini API) can enrich or override statistical recommendations in the future
 * without changing callers.
 */
export interface RestockAdvisorProvider {
  name: string;
  computeRecommendation(input: RestockEngineInput): Promise<RestockRecommendationDTO>;
}

export function calculateRestockMetrics(params: {
  productName: string;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  predicted7DayDemand: number;
  predicted30DayDemand: number;
  avgDailyDemand: number;
  supplierLeadTimeDays: number;
  costPrice: number;
  confidenceScore: number;
  algorithmUsed: ForecastAlgorithm;
  referenceDate?: Date;
}): Omit<
  RestockRecommendationDTO,
  "_id" | "productId" | "sku" | "categoryName" | "supplierName" | "status"
> {
  const {
    productName,
    currentStock,
    minStockLevel,
    safetyStock,
    predicted7DayDemand,
    predicted30DayDemand,
    avgDailyDemand,
    supplierLeadTimeDays,
    costPrice,
    confidenceScore,
    algorithmUsed,
    referenceDate = new Date(),
  } = params;

  const effectiveDaily =
    avgDailyDemand > 0 ? avgDailyDemand : predicted7DayDemand / 7;
  const leadTimeDemand = effectiveDaily * supplierLeadTimeDays;
  const reorderPoint = Math.ceil(leadTimeDemand + safetyStock);

  // Extra buffer if supplier lead time exceeds the 7-day planning horizon
  const extraLeadDays = Math.max(0, supplierLeadTimeDays - 7);
  const targetStockLevel = Math.max(
    reorderPoint,
    Math.ceil(predicted7DayDemand + safetyStock + extraLeadDays * effectiveDaily)
  );

  const recommendedRestockQty = Math.max(0, targetStockLevel - currentStock);
  const estimatedCost = Number((recommendedRestockQty * costPrice).toFixed(2));

  const daysUntilStockout =
    effectiveDaily > 0.05
      ? Number((currentStock / effectiveDaily).toFixed(1))
      : null;

  let priority: RestockPriority = "Low";
  if (
    currentStock === 0 ||
    (daysUntilStockout !== null &&
      daysUntilStockout <= Math.max(2, supplierLeadTimeDays)) ||
    currentStock < safetyStock
  ) {
    priority = "Critical";
  } else if (currentStock <= reorderPoint || currentStock <= minStockLevel) {
    priority = "High";
  } else if (recommendedRestockQty > 0) {
    priority = "Medium";
  }

  // Suggest ordering immediately if at/below reorder point, or on the date stock hits ROP
  const restockDate = new Date(referenceDate);
  if (priority === "Critical" || currentStock <= reorderPoint) {
    // Immediate order recommended
  } else if (daysUntilStockout !== null && effectiveDaily > 0.05) {
    const daysBuffer = Math.max(
      1,
      Math.floor((currentStock - reorderPoint) / effectiveDaily)
    );
    restockDate.setUTCDate(restockDate.getUTCDate() + Math.min(daysBuffer, 30));
  } else {
    restockDate.setUTCDate(restockDate.getUTCDate() + 14);
  }

  const explanation =
    recommendedRestockQty > 0
      ? `${productName} currently holds ${currentStock} units against a 7-day projected demand of ${predicted7DayDemand} units (${effectiveDaily.toFixed(1)}/day) and a ${safetyStock}-unit safety stock buffer. With a ${supplierLeadTimeDays}-day supplier lead time, the reorder point is ${reorderPoint} units. Ordering ${recommendedRestockQty} units restores stock to the ${targetStockLevel}-unit target level.`
      : `${productName} has ${currentStock} units on hand, which comfortably covers the ${predicted7DayDemand}-unit 7-day demand estimate, ${safetyStock}-unit safety stock, and ${reorderPoint}-unit reorder point (${supplierLeadTimeDays}-day lead time). No immediate purchase order is required.`;

  return {
    productName,
    supplierLeadTimeDays,
    currentStock,
    minStockLevel,
    safetyStock,
    predicted7DayDemand,
    predicted30DayDemand,
    avgDailyDemand: Number(effectiveDaily.toFixed(2)),
    reorderPoint,
    recommendedRestockQty,
    estimatedCost,
    suggestedRestockDate: restockDate.toISOString(),
    daysUntilStockout,
    priority,
    explanation,
    algorithmUsed,
    confidenceScore,
    isEstimate: true,
  };
}

export class StatisticalRestockAdvisor implements RestockAdvisorProvider {
  public readonly name = "ShelfSense Statistical Forecast Engine v1";

  async computeRecommendation(
    input: RestockEngineInput
  ): Promise<RestockRecommendationDTO> {
    const algorithm = input.algorithm ?? "ensemble";
    const forecast = generateProductForecast({
      productId: input.productId,
      productName: input.productName,
      sku: input.sku,
      currentStock: input.currentStock,
      sales: input.sales,
      algorithm,
      endDate: input.referenceDate,
    });

    const core = calculateRestockMetrics({
      productName: input.productName,
      currentStock: input.currentStock,
      minStockLevel: input.minStockLevel,
      safetyStock: input.safetyStock,
      predicted7DayDemand: forecast.next7DaysDemand,
      predicted30DayDemand: forecast.next30DaysDemand,
      avgDailyDemand: forecast.metrics.avgDailyDemand,
      supplierLeadTimeDays: input.supplierLeadTimeDays,
      costPrice: input.costPrice,
      confidenceScore: forecast.metrics.accuracyPercent,
      algorithmUsed: algorithm,
      referenceDate: input.referenceDate,
    });

    return {
      productId: input.productId,
      sku: input.sku,
      categoryName: input.categoryName,
      supplierName: input.supplierName,
      status: "pending",
      ...core,
    };
  }
}

export const defaultRestockAdvisor: RestockAdvisorProvider =
  new StatisticalRestockAdvisor();
