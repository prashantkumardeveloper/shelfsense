import { connectDB } from "@/lib/db";
import {
  Category,
  InventoryTransaction,
  Notification,
  Product,
  Sale,
} from "@/models";
import { computeExponentialSmoothing } from "@/services/forecasting";
import type { DashboardSummary, NotificationDTO } from "@/types";

export async function getDashboardSummary(filters: {
  days?: number;
  categoryId?: string;
}): Promise<DashboardSummary> {
  await connectDB();

  const days = filters.days && filters.days > 0 ? filters.days : 90;
  const categoryId =
    filters.categoryId && filters.categoryId !== "all"
      ? filters.categoryId
      : undefined;

  const productQuery = categoryId ? { category: categoryId } : {};
  const products = await Product.find(productQuery)
    .populate("category", "name color")
    .lean();

  const productIds = products.map((p) => p._id);
  const categories = await Category.find({}).lean();

  const totalProducts = products.length;
  let totalInventoryValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let isDemoDataPresent = false;

  const distMap = new Map<
    string,
    { category: string; count: number; stockUnits: number; value: number; color: string }
  >();

  for (const cat of categories) {
    distMap.set(String(cat._id), {
      category: cat.name,
      count: 0,
      stockUnits: 0,
      value: 0,
      color: cat.color || "#2563eb",
    });
  }

  for (const p of products) {
    if (p.isDemo) isDemoDataPresent = true;
    const invValue = p.currentStock * p.costPrice;
    totalInventoryValue += invValue;
    if (p.currentStock <= 0) {
      outOfStockCount++;
    } else if (p.currentStock <= p.minStockLevel) {
      lowStockCount++;
    }

    const catObj = p.category as unknown as {
      _id: unknown;
      name: string;
      color?: string;
    } | null;
    const catKey = catObj ? String(catObj._id) : "uncategorized";
    const entry = distMap.get(catKey) ?? {
      category: catObj?.name ?? "Uncategorized",
      count: 0,
      stockUnits: 0,
      value: 0,
      color: catObj?.color ?? "#64748b",
    };
    entry.count += 1;
    entry.stockUnits += p.currentStock;
    entry.value = Number((entry.value + invValue).toFixed(2));
    distMap.set(catKey, entry);
  }

  const startDate = new Date();
  startDate.setUTCDate(startDate.getUTCDate() - days);
  startDate.setUTCHours(0, 0, 0, 0);

  const saleMatch: Record<string, unknown> = {
    soldAt: { $gte: startDate },
  };
  if (categoryId) {
    saleMatch.product = { $in: productIds };
  }

  const sales = await Sale.find(saleMatch)
    .populate("product", "name sku currentStock")
    .sort({ soldAt: 1 })
    .lean();

  let totalSalesUnits = 0;
  let totalRevenue = 0;

  const monthlyMap = new Map<
    string,
    { month: string; revenue: number; units: number; orders: number }
  >();
  const dailyMap = new Map<string, number>();
  const topProdMap = new Map<
    string,
    {
      productId: string;
      name: string;
      sku: string;
      unitsSold: number;
      revenue: number;
      currentStock: number;
    }
  >();

  for (const s of sales) {
    totalSalesUnits += s.quantity;
    totalRevenue += s.totalAmount;

    const d = new Date(s.soldAt);
    const monthKey = d.toISOString().slice(0, 7);
    const monthEntry = monthlyMap.get(monthKey) ?? {
      month: monthKey,
      revenue: 0,
      units: 0,
      orders: 0,
    };
    monthEntry.revenue = Number((monthEntry.revenue + s.totalAmount).toFixed(2));
    monthEntry.units += s.quantity;
    monthEntry.orders += 1;
    monthlyMap.set(monthKey, monthEntry);

    const dayKey = d.toISOString().slice(0, 10);
    dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + s.quantity);

    const prodObj = s.product as unknown as {
      _id: unknown;
      name: string;
      sku: string;
      currentStock: number;
    } | null;
    if (prodObj) {
      const pid = String(prodObj._id);
      const curr = topProdMap.get(pid) ?? {
        productId: pid,
        name: prodObj.name,
        sku: prodObj.sku,
        unitsSold: 0,
        revenue: 0,
        currentStock: prodObj.currentStock,
      };
      curr.unitsSold += s.quantity;
      curr.revenue = Number((curr.revenue + s.totalAmount).toFixed(2));
      topProdMap.set(pid, curr);
    }
  }

  const monthlySalesOverview = Array.from(monthlyMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  // Calculate period-over-period growth from half-windows
  const halfIndex = Math.floor(sales.length / 2);
  const firstHalfRev = sales
    .slice(0, halfIndex)
    .reduce((acc, s) => acc + s.totalAmount, 0);
  const secondHalfRev = sales
    .slice(halfIndex)
    .reduce((acc, s) => acc + s.totalAmount, 0);
  const revenueGrowthPercent =
    firstHalfRev > 0
      ? Number((((secondHalfRev - firstHalfRev) / firstHalfRev) * 100).toFixed(1))
      : 0;

  // Build daily demand trend series (last 30 days within selected range)
  const trendWindow = Math.min(30, days);
  const trendDates: string[] = [];
  const trendActuals: number[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = trendWindow - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setUTCDate(today.getUTCDate() - i);
    const key = dt.toISOString().slice(0, 10);
    trendDates.push(key);
    trendActuals.push(dailyMap.get(key) ?? 0);
  }

  const smoothed = computeExponentialSmoothing(trendActuals, 0.3, 0.1).fitted;
  const productDemandTrends = trendDates.map((date, idx) => ({
    date,
    actualUnits: trendActuals[idx],
    smoothedDemand: smoothed[idx] ?? trendActuals[idx],
  }));

  // Stock movement analytics (inbound vs outbound vs adjustments)
  const txQuery: Record<string, unknown> = {
    createdAt: { $gte: startDate },
  };
  if (categoryId) {
    txQuery.product = { $in: productIds };
  }
  const transactions = await InventoryTransaction.find(txQuery)
    .sort({ createdAt: 1 })
    .lean();

  const movementMap = new Map<
    string,
    { date: string; inbound: number; outbound: number; adjustments: number }
  >();
  for (const tx of transactions) {
    const key = new Date(tx.createdAt).toISOString().slice(0, 10);
    const entry = movementMap.get(key) ?? {
      date: key,
      inbound: 0,
      outbound: 0,
      adjustments: 0,
    };
    if (tx.type === "INBOUND") entry.inbound += Math.abs(tx.quantityChange);
    else if (tx.type === "OUTBOUND") entry.outbound += Math.abs(tx.quantityChange);
    else entry.adjustments += Math.abs(tx.quantityChange);
    movementMap.set(key, entry);
  }

  const stockMovementAnalytics = Array.from(movementMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const notifications = await Notification.find({})
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  const recentAlerts: NotificationDTO[] = notifications.map((n) => ({
    _id: String(n._id),
    title: n.title,
    message: n.message,
    type: n.type,
    severity: n.severity,
    read: n.read,
    relatedProductId: n.relatedProductId ? String(n.relatedProductId) : undefined,
    createdAt: new Date(n.createdAt).toISOString(),
  }));

  return {
    kpis: {
      totalProducts,
      totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
      lowStockCount,
      outOfStockCount,
      totalSalesUnits,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      revenueGrowthPercent,
      avgOrderValue:
        sales.length > 0
          ? Number((totalRevenue / sales.length).toFixed(2))
          : 0,
    },
    monthlySalesOverview,
    inventoryDistribution: Array.from(distMap.values()).filter(
      (d) => d.count > 0
    ),
    productDemandTrends,
    topSellingProducts: Array.from(topProdMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 7),
    stockMovementAnalytics,
    recentAlerts,
    isDemoDataPresent,
  };
}
