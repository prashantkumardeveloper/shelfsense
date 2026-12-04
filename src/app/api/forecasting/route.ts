import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { Product, Sale } from "@/models";
import {
  FORECAST_DISCLAIMER,
  generateProductForecast,
} from "@/services/forecasting";
import type { ForecastAlgorithm } from "@/types";

const ALLOWED_ALGORITHMS = new Set<ForecastAlgorithm>([
  "ensemble",
  "exponential_smoothing",
  "weighted_moving_average",
  "simple_moving_average",
]);

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const productIdParam = searchParams.get("productId");
    const algoParam = (searchParams.get("algorithm") ??
      "ensemble") as ForecastAlgorithm;
    const algorithm: ForecastAlgorithm = ALLOWED_ALGORITHMS.has(algoParam)
      ? algoParam
      : "ensemble";
    const historyDays = Math.min(
      90,
      Math.max(14, Number(searchParams.get("days") ?? "60") || 60)
    );

    const products = await Product.find({})
      .populate("category", "name")
      .sort({ name: 1 })
      .lean();

    if (products.length === 0) {
      return NextResponse.json({
        selectedForecast: null,
        portfolioForecasts: [],
        products: [],
        disclaimer: FORECAST_DISCLAIMER,
      });
    }

    const selectedProduct =
      (productIdParam &&
        isValidObjectId(productIdParam) &&
        products.find((p) => String(p._id) === productIdParam)) ||
      products[0];

    const selectedSales = await Sale.find({ product: selectedProduct._id })
      .sort({ soldAt: 1 })
      .lean();

    const selectedForecast = generateProductForecast({
      productId: String(selectedProduct._id),
      productName: selectedProduct.name,
      sku: selectedProduct.sku,
      currentStock: selectedProduct.currentStock,
      sales: selectedSales.map((s) => ({
        date: s.soldAt,
        quantity: s.quantity,
        revenue: s.totalAmount,
      })),
      algorithm,
      historyDays,
    });

    // Compute portfolio forecast summary across all products
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 90);
    const allRecentSales = await Sale.find({ soldAt: { $gte: since } })
      .select("product quantity totalAmount soldAt")
      .lean();

    const salesGrouped = new Map<
      string,
      { date: Date; quantity: number; revenue: number }[]
    >();
    for (const s of allRecentSales) {
      const pid = String(s.product);
      const arr = salesGrouped.get(pid) ?? [];
      arr.push({ date: s.soldAt, quantity: s.quantity, revenue: s.totalAmount });
      salesGrouped.set(pid, arr);
    }

    const portfolioForecasts = products.map((p) => {
      const pSales = salesGrouped.get(String(p._id)) ?? [];
      const f = generateProductForecast({
        productId: String(p._id),
        productName: p.name,
        sku: p.sku,
        currentStock: p.currentStock,
        sales: pSales,
        algorithm,
        historyDays,
      });
      const cat = p.category as unknown as { name?: string } | null;
      return {
        productId: f.productId,
        productName: f.productName,
        sku: f.sku,
        categoryName: cat?.name ?? "General",
        currentStock: p.currentStock,
        next7DaysDemand: f.next7DaysDemand,
        next30DaysDemand: f.next30DaysDemand,
        avgDailyDemand: f.metrics.avgDailyDemand,
        accuracyPercent: f.metrics.accuracyPercent,
        mape: f.metrics.mape,
        trendDirection: f.metrics.trendDirection,
      };
    });

    return NextResponse.json({
      selectedForecast,
      portfolioForecasts,
      products: products.map((p) => ({
        _id: String(p._id),
        name: p.name,
        sku: p.sku,
        currentStock: p.currentStock,
      })),
      disclaimer: FORECAST_DISCLAIMER,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/forecasting");
  }
}
