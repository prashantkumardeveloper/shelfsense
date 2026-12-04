import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { Product, RestockRecommendation, Sale } from "@/models";
import { defaultRestockAdvisor } from "@/services/restock-engine";
import type { ForecastAlgorithm, RestockRecommendationDTO } from "@/types";

async function recomputeAllRecommendations(
  algorithm: ForecastAlgorithm = "ensemble"
) {
  const products = await Product.find({})
    .populate("category", "name")
    .populate("supplier", "name leadTimeDays")
    .lean();

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 90);
  const recentSales = await Sale.find({ soldAt: { $gte: since } })
    .select("product quantity totalAmount soldAt")
    .lean();

  const salesByProduct = new Map<
    string,
    { date: Date; quantity: number; revenue: number }[]
  >();
  for (const s of recentSales) {
    const pid = String(s.product);
    const list = salesByProduct.get(pid) ?? [];
    list.push({ date: s.soldAt, quantity: s.quantity, revenue: s.totalAmount });
    salesByProduct.set(pid, list);
  }

  const results: RestockRecommendationDTO[] = [];

  for (const prod of products) {
    const cat = prod.category as unknown as { name?: string } | null;
    const sup = prod.supplier as unknown as {
      name?: string;
      leadTimeDays?: number;
    } | null;

    const dto = await defaultRestockAdvisor.computeRecommendation({
      productId: String(prod._id),
      productName: prod.name,
      sku: prod.sku,
      categoryName: cat?.name ?? "Uncategorized",
      supplierName: sup?.name ?? "Primary Supplier",
      supplierLeadTimeDays: sup?.leadTimeDays ?? 5,
      costPrice: prod.costPrice,
      currentStock: prod.currentStock,
      minStockLevel: prod.minStockLevel,
      safetyStock: prod.safetyStock,
      sales: salesByProduct.get(String(prod._id)) ?? [],
      algorithm,
    });

    const saved = await RestockRecommendation.findOneAndUpdate(
      { product: prod._id },
      {
        product: prod._id,
        currentStock: dto.currentStock,
        predicted7DayDemand: dto.predicted7DayDemand,
        predicted30DayDemand: dto.predicted30DayDemand,
        avgDailyDemand: dto.avgDailyDemand,
        safetyStock: dto.safetyStock,
        reorderPoint: dto.reorderPoint,
        recommendedRestockQty: dto.recommendedRestockQty,
        suggestedRestockDate: new Date(dto.suggestedRestockDate),
        priority: dto.priority,
        status: dto.recommendedRestockQty > 0 ? "pending" : "completed",
        explanation: dto.explanation,
        algorithmUsed: dto.algorithmUsed,
        confidenceScore: dto.confidenceScore,
      },
      { upsert: true, new: true }
    ).lean();

    results.push({
      ...dto,
      _id: String(saved._id),
      status: saved.status,
    });
  }

  return results;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const priorityFilter = searchParams.get("priority") ?? "all";
    const statusFilter = searchParams.get("status") ?? "all";

    let existing = await RestockRecommendation.find({})
      .populate({
        path: "product",
        populate: [
          { path: "category", select: "name" },
          { path: "supplier", select: "name leadTimeDays" },
        ],
      })
      .lean();

    if (existing.length === 0) {
      await recomputeAllRecommendations("ensemble");
      existing = await RestockRecommendation.find({})
        .populate({
          path: "product",
          populate: [
            { path: "category", select: "name" },
            { path: "supplier", select: "name leadTimeDays" },
          ],
        })
        .lean();
    }

    const priorityRank: Record<string, number> = {
      Critical: 0,
      High: 1,
      Medium: 2,
      Low: 3,
    };

    const mapped: RestockRecommendationDTO[] = existing
      .filter((item) => item.product !== null)
      .map((item) => {
        const p = item.product as unknown as {
          _id: unknown;
          name: string;
          sku: string;
          costPrice: number;
          currentStock: number;
          minStockLevel: number;
          safetyStock: number;
          category?: { name?: string };
          supplier?: { name?: string; leadTimeDays?: number };
        };
        const effectiveDaily = item.avgDailyDemand || 0;
        const daysUntilStockout =
          effectiveDaily > 0.05
            ? Number((p.currentStock / effectiveDaily).toFixed(1))
            : null;
        return {
          _id: String(item._id),
          productId: String(p._id),
          productName: p.name,
          sku: p.sku,
          categoryName: p.category?.name ?? "Uncategorized",
          supplierName: p.supplier?.name ?? "Default Supplier",
          supplierLeadTimeDays: p.supplier?.leadTimeDays ?? 5,
          currentStock: p.currentStock,
          minStockLevel: p.minStockLevel,
          safetyStock: item.safetyStock,
          predicted7DayDemand: item.predicted7DayDemand,
          predicted30DayDemand: item.predicted30DayDemand,
          avgDailyDemand: item.avgDailyDemand,
          reorderPoint: item.reorderPoint,
          recommendedRestockQty: item.recommendedRestockQty,
          estimatedCost: Number(
            (item.recommendedRestockQty * (p.costPrice ?? 0)).toFixed(2)
          ),
          suggestedRestockDate: new Date(
            item.suggestedRestockDate
          ).toISOString(),
          daysUntilStockout,
          priority: item.priority,
          status: item.status,
          explanation: item.explanation,
          algorithmUsed: item.algorithmUsed,
          confidenceScore: item.confidenceScore,
          isEstimate: true,
        };
      })
      .sort((a, b) => {
        const diff = priorityRank[a.priority] - priorityRank[b.priority];
        if (diff !== 0) return diff;
        return b.recommendedRestockQty - a.recommendedRestockQty;
      });

    const summary = {
      total: mapped.length,
      critical: mapped.filter((r) => r.priority === "Critical").length,
      high: mapped.filter((r) => r.priority === "High").length,
      medium: mapped.filter((r) => r.priority === "Medium").length,
      low: mapped.filter((r) => r.priority === "Low").length,
      totalRecommendedUnits: mapped.reduce(
        (s, r) => s + r.recommendedRestockQty,
        0
      ),
      totalEstimatedCost: Number(
        mapped.reduce((s, r) => s + r.estimatedCost, 0).toFixed(2)
      ),
    };

    const filtered = mapped.filter((r) => {
      if (priorityFilter !== "all" && r.priority !== priorityFilter)
        return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });

    return NextResponse.json({
      recommendations: filtered,
      summary,
      advisorEngine: defaultRestockAdvisor.name,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/restock");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    await connectDB();

    let algorithm: ForecastAlgorithm = "ensemble";
    try {
      const body = await request.json();
      if (body?.algorithm) algorithm = body.algorithm;
    } catch {
      // Empty body defaults to ensemble
    }

    const recommendations = await recomputeAllRecommendations(algorithm);
    return NextResponse.json({
      message: `Recalculated restock recommendations for ${recommendations.length} products`,
      count: recommendations.length,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/restock");
  }
}
