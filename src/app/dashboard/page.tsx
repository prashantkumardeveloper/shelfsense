"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Database,
  DollarSign,
  PackageX,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import {
  InventoryDistributionChart,
  MonthlySalesChart,
  ProductDemandTrendsChart,
  StockMovementChart,
  TopSellingProductsChart,
} from "@/components/charts/dashboard-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { CategoryDTO, DashboardSummary } from "@/types";

export default function DashboardPage() {
  const [summary, setSummary] = React.useState<DashboardSummary | null>(null);
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [days, setDays] = React.useState("90");
  const [categoryId, setCategoryId] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [seeding, setSeeding] = React.useState(false);

  const [refreshTick, setRefreshTick] = React.useState(0);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, catRes] = await Promise.all([
        fetch(`/api/dashboard?days=${days}&categoryId=${categoryId}`, {
          cache: "no-store",
        }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      if (dashRes.ok) {
        setSummary(await dashRes.json());
      } else {
        toast.error("Failed to load dashboard analytics");
      }
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories ?? []);
      }
    } catch {
      toast.error("Unable to reach dashboard API");
    } finally {
      setLoading(false);
    }
  }, [days, categoryId]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/dashboard?days=${days}&categoryId=${categoryId}`, {
        cache: "no-store",
      }),
      fetch("/api/categories", { cache: "no-store" }),
    ])
      .then(async ([dashRes, catRes]) => {
        if (!active) return;
        if (dashRes.ok) {
          setSummary(await dashRes.json());
        } else {
          toast.error("Failed to load dashboard analytics");
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories ?? []);
        }
      })
      .catch(() => {
        if (active) toast.error("Unable to reach dashboard API");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, categoryId, refreshTick]);

  async function handleSeedDemo() {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not seed demo workspace");
        return;
      }
      toast.success("Demo retail dataset loaded!");
      await loadData();
    } catch {
      toast.error("Failed to seed demo data");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              Executive Inventory Dashboard
            </h1>
            {summary?.isDemoDataPresent && (
              <Badge variant="info">Demo Dataset Active</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time stock health, sales velocity, and inventory movement analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="90">Last 90 Days</SelectItem>
              <SelectItem value="180">Last 180 Days</SelectItem>
            </SelectContent>
          </Select>

          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-[190px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat._id} value={cat._id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              setLoading(true);
              setRefreshTick((t) => t + 1);
            }}
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-80 lg:col-span-2 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && summary && summary.kpis.totalProducts === 0 && (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="space-y-4 max-w-md mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Database className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">Your Inventory Workspace is Empty</h2>
            <p className="text-sm text-muted-foreground">
              Load our realistic retail demo dataset (32 products, 6 categories, 6 suppliers, and 95 days of sales history) or add your first product manually.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button onClick={handleSeedDemo} disabled={seeding}>
                {seeding ? "Loading Demo Data..." : "Load Demo Retail Dataset"}
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory">Add Product Manually</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards & Charts */}
      {!loading && summary && summary.kpis.totalProducts > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Total Products
                </CardTitle>
                <Boxes className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(summary.kpis.totalProducts)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Active tracked SKUs
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Inventory Value
                </CardTitle>
                <DollarSign className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(summary.kpis.totalInventoryValue)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Current stock at cost
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Low Stock Products
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {formatNumber(summary.kpis.lowStockCount)}
                </div>
                <Link
                  href="/dashboard/restock"
                  className="text-xs text-primary hover:underline inline-flex items-center gap-0.5 mt-1"
                >
                  Review restock <ArrowUpRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Out of Stock
                </CardTitle>
                <PackageX className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">
                  {formatNumber(summary.kpis.outOfStockCount)}
                </div>
                <Link
                  href="/dashboard/inventory?status=OUT_OF_STOCK"
                  className="text-xs text-primary hover:underline inline-flex items-center gap-0.5 mt-1"
                >
                  View urgent SKUs <ArrowUpRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Total Sales ({days}d)
                </CardTitle>
                <ShoppingBag className="h-4 w-4 text-sky-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(summary.kpis.totalSalesUnits)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Units sold in period
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Revenue ({days}d)
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(summary.kpis.totalRevenue)}
                </div>
                <p className="text-xs mt-1">
                  <span
                    className={
                      summary.kpis.revenueGrowthPercent >= 0
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-destructive font-medium"
                    }
                  >
                    {summary.kpis.revenueGrowthPercent >= 0 ? "+" : ""}
                    {summary.kpis.revenueGrowthPercent}%
                  </span>{" "}
                  <span className="text-muted-foreground">period trend</span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-3">
            <MonthlySalesChart data={summary.monthlySalesOverview} />
            <InventoryDistributionChart data={summary.inventoryDistribution} />
            <ProductDemandTrendsChart data={summary.productDemandTrends} />
            <TopSellingProductsChart data={summary.topSellingProducts} />
            <StockMovementChart data={summary.stockMovementAnalytics} />
          </div>
        </>
      )}
    </div>
  );
}
