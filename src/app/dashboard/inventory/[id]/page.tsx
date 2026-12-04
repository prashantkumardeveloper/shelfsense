"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpDown,
  Loader2,
  Package,
  TrendingUp,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatCurrency } from "@/lib/utils";
import type { InventoryTransactionDTO, ProductDTO, SaleDTO } from "@/types";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;

  const [product, setProduct] = React.useState<ProductDTO | null>(null);
  const [transactions, setTransactions] = React.useState<
    InventoryTransactionDTO[]
  >([]);
  const [recentSales, setRecentSales] = React.useState<SaleDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [adjustOpen, setAdjustOpen] = React.useState(false);
  const [adjustType, setAdjustType] = React.useState<
    "INBOUND" | "OUTBOUND" | "ADJUSTMENT"
  >("INBOUND");
  const [adjustQty, setAdjustQty] = React.useState("10");
  const [adjustNotes, setAdjustNotes] = React.useState("");
  const [savingAdjust, setSavingAdjust] = React.useState(false);

  const loadDetail = React.useCallback(async () => {
    if (!productId) return;
    try {
      const res = await fetch(`/api/products/${productId}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        toast.error("Failed to load product details");
        return;
      }
      const data = await res.json();
      setProduct(data.product);
      setTransactions(data.transactions ?? []);
      setRecentSales(data.recentSales ?? []);
    } catch {
      toast.error("Error loading product details");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  React.useEffect(() => {
    if (!productId) return;
    let active = true;
    fetch(`/api/products/${productId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          toast.error("Failed to load product details");
          return;
        }
        const data = await res.json();
        if (!active) return;
        setProduct(data.product);
        setTransactions(data.transactions ?? []);
        setRecentSales(data.recentSales ?? []);
      })
      .catch(() => {
        if (active) toast.error("Error loading product details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  async function handleStockAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!productId) return;
    setSavingAdjust(true);
    try {
      const res = await fetch(`/api/products/${productId}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: adjustType,
          quantity: Number(adjustQty),
          notes: adjustNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to adjust stock");
        return;
      }
      toast.success("Inventory updated successfully");
      setAdjustOpen(false);
      await loadDetail();
    } catch {
      toast.error("Network error adjusting stock");
    } finally {
      setSavingAdjust(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-44 md:col-span-2" />
          <Skeleton className="h-44" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <Card className="p-8 text-center">
        <p className="font-medium">Product not found.</p>
        <Button className="mt-4" asChild>
          <Link href="/dashboard/inventory">Back to Inventory</Link>
        </Button>
      </Card>
    );
  }

  const category =
    typeof product.category === "object" ? product.category : null;
  const supplier =
    typeof product.supplier === "object" ? product.supplier : null;
  const marginPct =
    product.price > 0
      ? (((product.price - product.costPrice) / product.price) * 100).toFixed(1)
      : "0";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard/inventory"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Inventory
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight">
              {product.name}
            </h1>
            <StockStatusBadge status={product.status} />
            <Badge variant="outline" className="font-mono">
              {product.sku}
            </Badge>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/forecasting?productId=${product._id}`}>
              <TrendingUp className="h-4 w-4" />
              View Forecast
            </Link>
          </Button>
          <Button onClick={() => setAdjustOpen(true)}>
            <ArrowUpDown className="h-4 w-4" />
            Adjust Stock
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Product Specifications</CardTitle>
            <CardDescription>{product.description || "No description provided."}</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border p-4 flex items-center justify-center bg-muted/40 min-h-[120px]">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="max-h-28 object-contain rounded"
                />
              ) : (
                <div className="text-center text-muted-foreground text-xs space-y-1">
                  <Package className="h-8 w-8 mx-auto" />
                  <span>{category?.name ?? "Retail SKU"}</span>
                </div>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-xs text-muted-foreground">Pricing &amp; Margin</p>
              <p>
                Selling Price:{" "}
                <strong className="text-foreground">
                  {formatCurrency(product.price)}
                </strong>
              </p>
              <p>
                Cost Price:{" "}
                <strong className="text-foreground">
                  {formatCurrency(product.costPrice)}
                </strong>
              </p>
              <p>
                Gross Margin:{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {marginPct}%
                </strong>
              </p>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-xs text-muted-foreground">Stock Thresholds</p>
              <p>
                Current Stock:{" "}
                <strong className="text-foreground">
                  {product.currentStock} {product.unit || "units"}
                </strong>
              </p>
              <p>
                Minimum Level:{" "}
                <strong className="text-foreground">{product.minStockLevel}</strong>
              </p>
              <p>
                Safety Buffer:{" "}
                <strong className="text-foreground">{product.safetyStock}</strong>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-primary" />
              Supplier Details
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p className="font-semibold text-base">{supplier?.name ?? "Unassigned"}</p>
            <p className="text-muted-foreground">
              Contact: {supplier?.contactName ?? "—"}
            </p>
            <p className="text-muted-foreground">
              Email: {supplier?.email ?? "—"}
            </p>
            <p className="text-muted-foreground">
              Phone: {supplier?.phone ?? "—"}
            </p>
            <Badge variant="info" className="mt-2">
              Lead Time: {supplier?.leadTimeDays ?? 5} days
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Audit Transactions & Recent Sales */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Inventory Audit Trail</CardTitle>
            <CardDescription>Recent inbound &amp; outbound stock movements</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No movements recorded.
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.slice(0, 8).map((tx) => (
                    <TableRow key={tx._id}>
                      <TableCell>
                        <Badge
                          variant={
                            tx.type === "INBOUND"
                              ? "success"
                              : tx.type === "OUTBOUND"
                                ? "warning"
                                : "info"
                          }
                        >
                          {tx.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {tx.quantityChange > 0
                          ? `+${tx.quantityChange}`
                          : tx.quantityChange}
                      </TableCell>
                      <TableCell className="text-xs">
                        {tx.previousStock} &rarr; <strong>{tx.newStock}</strong>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {tx.reference || "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Sales History</CardTitle>
            <CardDescription>Latest recorded orders for this SKU</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Channel</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentSales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No recent sales.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentSales.slice(0, 8).map((s) => (
                    <TableRow key={s._id}>
                      <TableCell className="text-xs">
                        {new Date(s.soldAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-semibold">{s.quantity}</TableCell>
                      <TableCell>{formatCurrency(s.totalAmount)}</TableCell>
                      <TableCell className="capitalize text-xs">
                        {(s.channel ?? "in_store").replace("_", " ")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Adjust Stock Modal */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock for {product.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleStockAdjust} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Movement Type</Label>
              <Select
                value={adjustType}
                onValueChange={(v) =>
                  setAdjustType(v as "INBOUND" | "OUTBOUND" | "ADJUSTMENT")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INBOUND">Inbound Restock (+)</SelectItem>
                  <SelectItem value="OUTBOUND">Outbound Removal (-)</SelectItem>
                  <SelectItem value="ADJUSTMENT">Set Exact Count (=)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adjQty">Quantity</Label>
              <Input
                id="adjQty"
                type="number"
                min={adjustType === "ADJUSTMENT" ? 0 : 1}
                required
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adjNotes">Notes / Reference</Label>
              <Input
                id="adjNotes"
                placeholder="e.g., PO-2045 received"
                value={adjustNotes}
                onChange={(e) => setAdjustNotes(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingAdjust}>
                {savingAdjust && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Stock Update
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
