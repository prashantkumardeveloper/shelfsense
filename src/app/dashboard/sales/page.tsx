"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DollarSign,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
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
  Dialog,
  DialogContent,
  DialogDescription,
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
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/lib/utils";
import type { ProductDTO, SaleDTO } from "@/types";

interface SalesResponse {
  sales: SaleDTO[];
  summary: {
    totalRevenue: number;
    totalUnits: number;
    totalOrders: number;
  };
  productBreakdown: {
    productId: string;
    name: string;
    sku: string;
    unitsSold: number;
    revenue: number;
  }[];
  pagination: { page: number; totalPages: number; total: number };
}

export default function SalesPage() {
  const [data, setData] = React.useState<SalesResponse | null>(null);
  const [products, setProducts] = React.useState<ProductDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [channel, setChannel] = React.useState("all");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedProdId, setSelectedProdId] = React.useState("");
  const [quantity, setQuantity] = React.useState("1");
  const [saleChannel, setSaleChannel] = React.useState<
    "in_store" | "online" | "wholesale"
  >("in_store");
  const [customerName, setCustomerName] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const fetchSales = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        channel,
      });
      if (search.trim()) params.set("search", search.trim());
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const res = await fetch(`/api/sales?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      } else {
        toast.error("Failed to fetch sales history");
      }
    } catch {
      toast.error("Error loading sales");
    } finally {
      setLoading(false);
    }
  }, [page, channel, search, fromDate, toDate]);

  const fetchProducts = React.useCallback(async () => {
    try {
      const res = await fetch("/api/products?limit=100", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const list = (json.products ?? []) as ProductDTO[];
        setProducts(list);
        const firstAvailable = list.find((p) => p.currentStock > 0) ?? list[0];
        if (firstAvailable && !selectedProdId) {
          setSelectedProdId(firstAvailable._id);
        }
      }
    } catch {
      // ignore
    }
  }, [selectedProdId]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/products?limit=100", { cache: "no-store" })
      .then(async (res) => {
        if (!active || !res.ok) return;
        const json = await res.json();
        const list = (json.products ?? []) as ProductDTO[];
        if (!active) return;
        setProducts(list);
        const firstAvailable = list.find((p) => p.currentStock > 0) ?? list[0];
        if (firstAvailable) {
          setSelectedProdId((prev) => prev || firstAvailable._id);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: "15",
      channel,
    });
    if (search.trim()) params.set("search", search.trim());
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);

    fetch(`/api/sales?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          setData(await res.json());
        } else {
          toast.error("Failed to fetch sales history");
        }
      })
      .catch(() => {
        if (active) toast.error("Error loading sales");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, channel, search, fromDate, toDate]);

  const activeProduct = products.find((p) => p._id === selectedProdId);

  async function handleRecordSale(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProdId) {
      toast.error("Please select a product");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: selectedProdId,
          quantity: Number(quantity),
          channel: saleChannel,
          customerName: customerName.trim(),
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not record sale");
        return;
      }
      toast.success(
        `Sale recorded! Inventory automatically updated to ${json.updatedStock} units.`
      );
      setModalOpen(false);
      setQuantity("1");
      setCustomerName("");
      setNotes("");
      await Promise.all([fetchSales(), fetchProducts()]);
    } catch {
      toast.error("Network error recording sale");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Sales &amp; Revenue Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Log retail orders with automatic atomic stock deduction and channel analytics.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Record Sale
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Filtered Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(data?.summary.totalRevenue ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Units Sold
            </CardTitle>
            <ShoppingBag className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(data?.summary.totalUnits ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Transactions
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(data?.summary.totalOrders ?? 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product-wise Revenue Chart */}
      {data && data.productBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Product-Wise Revenue Performance</CardTitle>
            <CardDescription>Top revenue-generating SKUs matching current filters</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.productBreakdown}
                margin={{ top: 10, right: 16, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="sku"
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => formatCompactCurrency(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "0.75rem",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--card)",
                    color: "var(--card-foreground)",
                  }}
                />
                <Bar
                  dataKey="revenue"
                  name="Revenue ($)"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search SKU, product, customer..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            value={channel}
            onValueChange={(v) => {
              setChannel(v);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Channels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Channels</SelectItem>
              <SelectItem value="in_store">In-Store POS</SelectItem>
              <SelectItem value="online">Online Store</SelectItem>
              <SelectItem value="wholesale">Wholesale</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="date"
            aria-label="From Date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <Input
            type="date"
            aria-label="To Date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sales History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3 py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : !data || data.sales.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No sales records found for the selected filters.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.sales.map((s) => {
                    const prod =
                      typeof s.product === "object" && s.product
                        ? s.product
                        : null;
                    return (
                      <TableRow key={s._id}>
                        <TableCell className="text-xs">
                          {new Date(s.soldAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {prod?.name ?? "Product"}
                          </div>
                          <div className="text-xs font-mono text-muted-foreground">
                            {prod?.sku ?? ""}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-xs">
                            {(s.channel ?? "in_store").replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {s.customerName || "Retail Customer"}
                        </TableCell>
                        <TableCell className="font-semibold">{s.quantity}</TableCell>
                        <TableCell>{formatCurrency(s.unitPrice)}</TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(s.totalAmount)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border mt-4 text-sm">
                  <span className="text-muted-foreground">
                    Page {page} of {data.pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Record Sale Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record New Sale</DialogTitle>
            <DialogDescription>
              Deducts sold units from inventory automatically and logs an audit transaction.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRecordSale} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Product</Label>
              <Select value={selectedProdId} onValueChange={setSelectedProdId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.name} ({p.sku}) — {p.currentStock} in stock
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeProduct && (
                <p className="text-xs text-muted-foreground">
                  Unit price: {formatCurrency(activeProduct.price)} &bull;
                  Available: {activeProduct.currentStock} units
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="saleQty">Quantity</Label>
                <Input
                  id="saleQty"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Sales Channel</Label>
                <Select
                  value={saleChannel}
                  onValueChange={(v) =>
                    setSaleChannel(v as "in_store" | "online" | "wholesale")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_store">In-Store POS</SelectItem>
                    <SelectItem value="online">Online Store</SelectItem>
                    <SelectItem value="wholesale">Wholesale</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custName">Customer Name (Optional)</Label>
              <Input
                id="custName"
                placeholder="Walk-in customer or company"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="saleNotes">Notes (Optional)</Label>
              <Input
                id="saleNotes"
                placeholder="Invoice or order reference"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {activeProduct && (
              <div className="rounded-lg bg-muted/60 p-3 flex items-center justify-between text-sm">
                <span>Estimated Order Total:</span>
                <strong>
                  {formatCurrency(
                    activeProduct.price * Math.max(0, Number(quantity) || 0)
                  )}
                </strong>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm &amp; Update Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
