"use client";

import * as React from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertCircle,
  BarChart2,
  CalendarDays,
  Gauge,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ForecastAlgorithm, ProductForecastResult } from "@/types";

interface PortfolioRow {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  currentStock: number;
  next7DaysDemand: number;
  next30DaysDemand: number;
  avgDailyDemand: number;
  accuracyPercent: number;
  mape: number;
  trendDirection: "Rising" | "Stable" | "Declining";
}

interface ForecastingPayload {
  selectedForecast: ProductForecastResult | null;
  portfolioForecasts: PortfolioRow[];
  products: { _id: string; name: string; sku: string; currentStock: number }[];
  disclaimer: string;
}

export default function ForecastingPage() {
  const [data, setData] = React.useState<ForecastingPayload | null>(null);
  const [productId, setProductId] = React.useState<string>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("productId") ?? "";
    }
    return "";
  });
  const [algorithm, setAlgorithm] =
    React.useState<ForecastAlgorithm>("ensemble");
  const [historyDays, setHistoryDays] = React.useState("60");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      algorithm,
      days: historyDays,
    });
    if (productId) params.set("productId", productId);

    fetch(`/api/forecasting?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          toast.error("Failed to compute demand forecast");
          return;
        }
        const json = (await res.json()) as ForecastingPayload;
        if (!active) return;
        setData(json);
        if (!productId && json.selectedForecast) {
          setProductId(json.selectedForecast.productId);
        }
      })
      .catch(() => {
        if (active) toast.error("Error loading forecasting service");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, algorithm, historyDays]);

  const f = data?.selectedForecast;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            AI Demand Forecasting
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Time-series projections using Moving Average, Exponential Smoothing, and weekday seasonality.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger className="w-[230px]">
              <SelectValue placeholder="Select product" />
            </SelectTrigger>
            <SelectContent>
              {(data?.products ?? []).map((p) => (
                <SelectItem key={p._id} value={p._id}>
                  {p.name} ({p.sku})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={algorithm}
            onValueChange={(v) => setAlgorithm(v as ForecastAlgorithm)}
          >
            <SelectTrigger className="w-[215px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ensemble">Ensemble (Recommended)</SelectItem>
              <SelectItem value="exponential_smoothing">
                Exponential Smoothing
              </SelectItem>
              <SelectItem value="weighted_moving_average">
                Weighted Moving Average
              </SelectItem>
              <SelectItem value="simple_moving_average">
                Simple Moving Average
              </SelectItem>
            </SelectContent>
          </Select>

          <Select value={historyDays} onValueChange={setHistoryDays}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30d History</SelectItem>
              <SelectItem value="60">60d History</SelectItem>
              <SelectItem value="90">90d History</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Statistical Estimate Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30 p-4 text-xs sm:text-sm text-sky-900 dark:text-sky-200">
        <AlertCircle className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
        <div>
          {data?.disclaimer ??
            "Statistical Estimates Only: Forecasts are generated mathematically from historical sales records and are not guaranteed future sales."}
        </div>
      </div>

      {loading && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      )}

      {!loading && f && (
        <>
          {/* Forecast Metrics KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Next 7-Day Demand (Est.)
                </CardTitle>
                <CalendarDays className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {f.next7DaysDemand} units
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Current stock: {f.currentStock} units
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Next 30-Day Demand (Est.)
                </CardTitle>
                <BarChart2 className="h-4 w-4 text-sky-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {f.next30DaysDemand} units
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Avg velocity: {f.metrics.avgDailyDemand} / day
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Model Accuracy
                </CardTitle>
                <Gauge className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {f.metrics.accuracyPercent}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  MAE {f.metrics.mae} &bull; RMSE {f.metrics.rmse} &bull; MAPE{" "}
                  {f.metrics.mape}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Demand Trend
                </CardTitle>
                {f.metrics.trendDirection === "Declining" ? (
                  <TrendingDown className="h-4 w-4 text-amber-500" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">
                    {f.metrics.trendDirection}
                  </span>
                  <Badge
                    variant={
                      f.metrics.trendDirection === "Rising"
                        ? "success"
                        : f.metrics.trendDirection === "Declining"
                          ? "warning"
                          : "secondary"
                    }
                  >
                    Slope {f.metrics.trendSlope}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Analyzed {f.historicalDaysAnalyzed} days
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Main Time-Series Forecast Chart */}
          <Card>
            <CardHeader>
              <CardTitle>
                {f.productName} ({f.sku}) — Historical vs 30-Day Predicted Demand
              </CardTitle>
              <CardDescription>
                Actual daily sales (trailing 30 days) followed by 30-day estimated demand &amp; confidence bounds
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={f.series}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => String(v).slice(5)}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "0.75rem",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--card)",
                      color: "var(--card-foreground)",
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="upperBound"
                    name="Upper Est. Bound"
                    stroke="none"
                    fill="#38bdf8"
                    fillOpacity={0.16}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Actual Units Sold"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    dot={{ r: 2 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Forecasted / Fitted (Est.)"
                    stroke="#10b981"
                    strokeWidth={2.4}
                    strokeDasharray="5 3"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Seasonality & Monthly Trends */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Sales Seasonality by Day of Week</CardTitle>
                <CardDescription>
                  Relative demand multiplier across weekdays (1.0 = average day)
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={f.weekdaySeasonality}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "0.75rem",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        color: "var(--card-foreground)",
                      }}
                    />
                    <Bar
                      dataKey="avgUnits"
                      name="Avg Units / Day"
                      fill="#8b5cf6"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Demand Trend</CardTitle>
                <CardDescription>
                  Historical monthly units sold over the last 90 days
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={f.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "0.75rem",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        color: "var(--card-foreground)",
                      }}
                    />
                    <Bar
                      dataKey="units"
                      name="Monthly Units"
                      fill="#0ea5e9"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Portfolio Summary Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Product-Wise Demand Forecast Summary
              </CardTitle>
              <CardDescription>
                Click any product row to inspect its detailed forecast curve
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Daily Avg</TableHead>
                    <TableHead>7-Day Est.</TableHead>
                    <TableHead>30-Day Est.</TableHead>
                    <TableHead>Accuracy</TableHead>
                    <TableHead>Trend</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.portfolioForecasts ?? []).map((row) => (
                    <TableRow
                      key={row.productId}
                      className="cursor-pointer"
                      onClick={() => setProductId(row.productId)}
                    >
                      <TableCell>
                        <div className="font-medium">{row.productName}</div>
                        <div className="text-xs font-mono text-muted-foreground">
                          {row.sku}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {row.categoryName}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {row.currentStock}
                      </TableCell>
                      <TableCell>{row.avgDailyDemand}/day</TableCell>
                      <TableCell className="font-semibold text-primary">
                        {row.next7DaysDemand}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {row.next30DaysDemand}
                      </TableCell>
                      <TableCell>{row.accuracyPercent}%</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            row.trendDirection === "Rising"
                              ? "success"
                              : row.trendDirection === "Declining"
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {row.trendDirection}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
