import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCsv } from "@/lib/utils";
import { Product, RestockRecommendation, Sale } from "@/models";
import { generateProductForecast } from "@/services/forecasting";

type ReportType = "inventory" | "sales" | "forecast" | "restock" | "revenue";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const type = (searchParams.get("type") ?? "inventory") as ReportType;
    const format = searchParams.get("format") ?? "json";

    let headers: string[] = [];
    let rows: (string | number | boolean | null | undefined)[][] = [];
    let records: Record<string, unknown>[] = [];
    const filename = `shelfsense-${type}-report.csv`;

    if (type === "inventory") {
      const products = await Product.find({})
        .populate("category", "name")
        .populate("supplier", "name leadTimeDays")
        .sort({ name: 1 })
        .lean();

      headers = [
        "SKU",
        "Product Name",
        "Category",
        "Supplier",
        "Current Stock",
        "Min Stock",
        "Safety Stock",
        "Unit Cost ($)",
        "Selling Price ($)",
        "Inventory Value ($)",
        "Status",
      ];

      records = products.map((p) => {
        const cat = p.category as unknown as { name?: string } | null;
        const sup = p.supplier as unknown as { name?: string } | null;
        const val = Number((p.currentStock * p.costPrice).toFixed(2));
        return {
          sku: p.sku,
          name: p.name,
          category: cat?.name ?? "Uncategorized",
          supplier: sup?.name ?? "Unassigned",
          currentStock: p.currentStock,
          minStockLevel: p.minStockLevel,
          safetyStock: p.safetyStock,
          costPrice: p.costPrice,
          price: p.price,
          inventoryValue: val,
          status: p.status,
        };
      });

      rows = records.map((r) => [
        String(r.sku),
        String(r.name),
        String(r.category),
        String(r.supplier),
        Number(r.currentStock),
        Number(r.minStockLevel),
        Number(r.safetyStock),
        Number(r.costPrice),
        Number(r.price),
        Number(r.inventoryValue),
        String(r.status),
      ]);
    } else if (type === "sales") {
      const sales = await Sale.find({})
        .populate("product", "name sku")
        .sort({ soldAt: -1 })
        .limit(500)
        .lean();

      headers = [
        "Sale Date",
        "SKU",
        "Product Name",
        "Quantity",
        "Unit Price ($)",
        "Total Amount ($)",
        "Channel",
        "Customer",
      ];

      records = sales.map((s) => {
        const prod = s.product as unknown as { name?: string; sku?: string } | null;
        return {
          soldAt: new Date(s.soldAt).toISOString().slice(0, 10),
          sku: prod?.sku ?? "N/A",
          productName: prod?.name ?? "Deleted Product",
          quantity: s.quantity,
          unitPrice: s.unitPrice,
          totalAmount: s.totalAmount,
          channel: s.channel,
          customerName: s.customerName ?? "Retail Customer",
        };
      });

      rows = records.map((r) => [
        String(r.soldAt),
        String(r.sku),
        String(r.productName),
        Number(r.quantity),
        Number(r.unitPrice),
        Number(r.totalAmount),
        String(r.channel),
        String(r.customerName),
      ]);
    } else if (type === "forecast") {
      const products = await Product.find({}).sort({ name: 1 }).lean();
      const since = new Date();
      since.setUTCDate(since.getUTCDate() - 90);
      const sales = await Sale.find({ soldAt: { $gte: since } }).lean();
      const grouped = new Map<
        string,
        { date: Date; quantity: number; revenue: number }[]
      >();
      for (const s of sales) {
        const pid = String(s.product);
        const list = grouped.get(pid) ?? [];
        list.push({ date: s.soldAt, quantity: s.quantity, revenue: s.totalAmount });
        grouped.set(pid, list);
      }

      headers = [
        "SKU",
        "Product Name",
        "Current Stock",
        "Avg Daily Demand",
        "Predicted 7-Day Demand (Est.)",
        "Predicted 30-Day Demand (Est.)",
        "Trend",
        "Accuracy (%)",
        "MAPE (%)",
      ];

      records = products.map((p) => {
        const f = generateProductForecast({
          productId: String(p._id),
          productName: p.name,
          sku: p.sku,
          currentStock: p.currentStock,
          sales: grouped.get(String(p._id)) ?? [],
          algorithm: "ensemble",
        });
        return {
          sku: f.sku,
          productName: f.productName,
          currentStock: f.currentStock,
          avgDailyDemand: f.metrics.avgDailyDemand,
          next7DaysDemand: f.next7DaysDemand,
          next30DaysDemand: f.next30DaysDemand,
          trendDirection: f.metrics.trendDirection,
          accuracyPercent: f.metrics.accuracyPercent,
          mape: f.metrics.mape,
        };
      });

      rows = records.map((r) => [
        String(r.sku),
        String(r.productName),
        Number(r.currentStock),
        Number(r.avgDailyDemand),
        Number(r.next7DaysDemand),
        Number(r.next30DaysDemand),
        String(r.trendDirection),
        Number(r.accuracyPercent),
        Number(r.mape),
      ]);
    } else if (type === "restock") {
      const recs = await RestockRecommendation.find({})
        .populate({
          path: "product",
          populate: { path: "supplier", select: "name leadTimeDays" },
        })
        .lean();

      headers = [
        "SKU",
        "Product Name",
        "Supplier",
        "Current Stock",
        "Predicted 7d Demand",
        "Safety Stock",
        "Reorder Point",
        "Recommended Qty",
        "Priority",
        "Suggested Date",
        "Status",
      ];

      records = recs
        .filter((r) => r.product !== null)
        .map((r) => {
          const p = r.product as unknown as {
            sku: string;
            name: string;
            currentStock: number;
            supplier?: { name?: string };
          };
          return {
            sku: p.sku,
            productName: p.name,
            supplier: p.supplier?.name ?? "Primary Supplier",
            currentStock: p.currentStock,
            predicted7DayDemand: r.predicted7DayDemand,
            safetyStock: r.safetyStock,
            reorderPoint: r.reorderPoint,
            recommendedRestockQty: r.recommendedRestockQty,
            priority: r.priority,
            suggestedRestockDate: new Date(r.suggestedRestockDate)
              .toISOString()
              .slice(0, 10),
            status: r.status,
          };
        });

      rows = records.map((r) => [
        String(r.sku),
        String(r.productName),
        String(r.supplier),
        Number(r.currentStock),
        Number(r.predicted7DayDemand),
        Number(r.safetyStock),
        Number(r.reorderPoint),
        Number(r.recommendedRestockQty),
        String(r.priority),
        String(r.suggestedRestockDate),
        String(r.status),
      ]);
    } else if (type === "revenue") {
      const agg = await Sale.aggregate([
        {
          $lookup: {
            from: "products",
            localField: "product",
            foreignField: "_id",
            as: "prod",
          },
        },
        { $unwind: "$prod" },
        {
          $group: {
            _id: "$product",
            sku: { $first: "$prod.sku" },
            productName: { $first: "$prod.name" },
            costPrice: { $first: "$prod.costPrice" },
            unitsSold: { $sum: "$quantity" },
            grossRevenue: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { grossRevenue: -1 } },
      ]);

      headers = [
        "SKU",
        "Product Name",
        "Orders",
        "Units Sold",
        "Gross Revenue ($)",
        "Est. COGS ($)",
        "Gross Profit ($)",
        "Margin (%)",
      ];

      records = agg.map((row) => {
        const rev = Number((row.grossRevenue ?? 0).toFixed(2));
        const cogs = Number(((row.unitsSold ?? 0) * (row.costPrice ?? 0)).toFixed(2));
        const profit = Number((rev - cogs).toFixed(2));
        const margin = rev > 0 ? Number(((profit / rev) * 100).toFixed(1)) : 0;
        return {
          sku: row.sku,
          productName: row.productName,
          orderCount: row.orderCount,
          unitsSold: row.unitsSold,
          grossRevenue: rev,
          estimatedCogs: cogs,
          grossProfit: profit,
          marginPercent: margin,
        };
      });

      rows = records.map((r) => [
        String(r.sku),
        String(r.productName),
        Number(r.orderCount),
        Number(r.unitsSold),
        Number(r.grossRevenue),
        Number(r.estimatedCogs),
        Number(r.grossProfit),
        Number(r.marginPercent),
      ]);
    } else {
      return NextResponse.json(
        { error: "Unsupported report type" },
        { status: 400 }
      );
    }

    if (format === "csv") {
      const csv = generateCsv(headers, rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    return NextResponse.json({
      type,
      headers,
      records,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/reports");
  }
}
