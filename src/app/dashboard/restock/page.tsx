"use client";

import * as React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  PackagePlus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatCurrency } from "@/lib/utils";
import type { RestockPriority, RestockRecommendationDTO } from "@/types";

interface RestockPayload {
  recommendations: RestockRecommendationDTO[];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    totalRecommendedUnits: number;
    totalEstimatedCost: number;
  };
  advisorEngine: string;
}

function priorityVariant(
  p: RestockPriority
): "destructive" | "warning" | "info" | "success" {
  if (p === "Critical") return "destructive";
  if (p === "High") return "warning";
  if (p === "Medium") return "info";
  return "success";
}

export default function RestockPage() {
  const [data, setData] = React.useState<RestockPayload | null>(null);
  const [priority, setPriority] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [recomputing, setRecomputing] = React.useState(false);
  const [actingId, setActingId] = React.useState<string | null>(null);

  const loadRecommendations = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        priority,
        status: statusFilter,
      });
      const res = await fetch(`/api/restock?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        toast.error("Failed to fetch restock recommendations");
        return;
      }
      setData(await res.json());
    } catch {
      toast.error("Unable to reach restock advisor");
    } finally {
      setLoading(false);
    }
  }, [priority, statusFilter]);

  React.useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      priority,
      status: statusFilter,
    });
    fetch(`/api/restock?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          toast.error("Failed to fetch restock recommendations");
          return;
        }
        const json = await res.json();
        if (active) setData(json);
      })
      .catch(() => {
        if (active) toast.error("Unable to reach restock advisor");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [priority, statusFilter]);

  async function handleRecalculate() {
    setRecomputing(true);
    try {
      const res = await fetch("/api/restock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: "ensemble" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Recalculation failed");
        return;
      }
      toast.success(json.message);
      await loadRecommendations();
    } catch {
      toast.error("Network error recalculating recommendations");
    } finally {
      setRecomputing(false);
    }
  }

  async function handleAction(
    rec: RestockRecommendationDTO,
    action: "apply" | "mark_ordered" | "dismiss"
  ) {
    if (!rec._id) return;
    setActingId(rec._id);
    try {
      const res = await fetch(`/api/restock/${rec._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Action failed");
        return;
      }
      toast.success(
        action === "apply"
          ? `Restocked ${rec.productName} (+${rec.recommendedRestockQty} units)`
          : action === "mark_ordered"
            ? `Marked ${rec.productName} as ordered`
            : `Dismissed recommendation for ${rec.productName}`
      );
      await loadRecommendations();
    } catch {
      toast.error("Network error updating recommendation");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight">
              AI Smart Restock Recommendations
            </h1>
            <Badge variant="info">
              <Sparkles className="h-3 w-3" />
              Explainable Engine
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Transparent reorder quantities computed from predicted demand, safety stock, supplier lead time, and reorder points.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="Critical">Critical</SelectItem>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="ordered">Ordered</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={handleRecalculate} disabled={recomputing}>
            {recomputing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Recalculate
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {data && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs text-muted-foreground">
                Critical
              </CardTitle>
              <AlertOctagon className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {data.summary.critical}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs text-muted-foreground">
                High Priority
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {data.summary.high}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs text-muted-foreground">
                Medium / Healthy
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {data.summary.medium + data.summary.low}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs text-muted-foreground">
                Units to Order
              </CardTitle>
              <PackagePlus className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {data.summary.totalRecommendedUnits}
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-2 lg:col-span-1">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs text-muted-foreground">
                Est. Restock Cost
              </CardTitle>
              <Clock className="h-4 w-4 text-sky-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(data.summary.totalEstimatedCost)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Disclaimer */}
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0 text-primary" />
        <span>
          Engine: <strong>{data?.advisorEngine ?? "Statistical Advisor"}</strong>.
          Demand numbers are statistical estimates derived from historical sales velocity, not guaranteed sales.
        </span>
      </div>

      {/* Recommendations List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : !data || data.recommendations.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No restock recommendations match the selected filter.
        </Card>
      ) : (
        <div className="space-y-4">
          {data.recommendations.map((rec) => (
            <Card
              key={rec.productId}
              className="hover:border-primary/40 transition-colors"
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <CardTitle className="text-lg">
                        {rec.productName}
                      </CardTitle>
                      <Badge variant="outline" className="font-mono text-xs">
                        {rec.sku}
                      </Badge>
                      <Badge variant={priorityVariant(rec.priority)}>
                        {rec.priority} Priority
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {rec.status}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">
                      Supplier: {rec.supplierName} ({rec.supplierLeadTimeDays}-day lead time) &bull;
                      Suggested Restock Date:{" "}
                      <strong>
                        {new Date(rec.suggestedRestockDate).toLocaleDateString()}
                      </strong>
                    </CardDescription>
                  </div>

                  {rec.recommendedRestockQty > 0 && rec.status !== "completed" && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={actingId === rec._id}
                        onClick={() => handleAction(rec, "apply")}
                      >
                        {actingId === rec._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <PackagePlus className="h-4 w-4" />
                        )}
                        Apply Restock (+{rec.recommendedRestockQty})
                      </Button>
                      {rec.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actingId === rec._id}
                          onClick={() => handleAction(rec, "mark_ordered")}
                        >
                          Mark Ordered
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
                  <div className="rounded-lg border border-border p-3 bg-background/50">
                    <span className="text-xs text-muted-foreground block">
                      Current Stock
                    </span>
                    <span className="font-bold text-base">
                      {rec.currentStock} units
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-background/50">
                    <span className="text-xs text-muted-foreground block">
                      7-Day Forecast (Est.)
                    </span>
                    <span className="font-bold text-base">
                      {rec.predicted7DayDemand} units
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-background/50">
                    <span className="text-xs text-muted-foreground block">
                      Minimum / Safety
                    </span>
                    <span className="font-bold text-base">
                      {rec.minStockLevel} / {rec.safetyStock}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-background/50">
                    <span className="text-xs text-muted-foreground block">
                      Reorder Point
                    </span>
                    <span className="font-bold text-base">
                      {rec.reorderPoint} units
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-primary/5 border-primary/30">
                    <span className="text-xs text-primary block font-medium">
                      Recommended Qty
                    </span>
                    <span className="font-extrabold text-base text-primary">
                      {rec.recommendedRestockQty} units
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-background/50">
                    <span className="text-xs text-muted-foreground block">
                      Est. Days Left
                    </span>
                    <span className="font-bold text-base">
                      {rec.daysUntilStockout !== null
                        ? `${rec.daysUntilStockout} days`
                        : "N/A"}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-muted/60 p-3.5 text-xs sm:text-sm text-foreground leading-relaxed">
                  <strong className="text-primary">Explanation:</strong>{" "}
                  {rec.explanation}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
