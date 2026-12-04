"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowUpDown,
  Eye,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatCurrency } from "@/lib/utils";
import { productSchema } from "@/lib/validators";
import type { CategoryDTO, ProductDTO, SupplierDTO } from "@/types";
import type { z } from "zod";

type ProductFormValues = z.input<typeof productSchema>;

export default function InventoryPage() {
  const [products, setProducts] = React.useState<ProductDTO[]>([]);
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [suppliers, setSuppliers] = React.useState<SupplierDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState("updatedAt");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<ProductDTO | null>(
    null
  );
  const [deletingProduct, setDeletingProduct] =
    React.useState<ProductDTO | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      imageUrl: "",
      category: "",
      supplier: "",
      price: 0,
      costPrice: 0,
      currentStock: 0,
      minStockLevel: 10,
      safetyStock: 10,
      unit: "units",
    },
  });

  const watchedCategory = useWatch({ control, name: "category" });
  const watchedSupplier = useWatch({ control, name: "supplier" });

  const fetchProducts = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        sortBy,
        sortOrder,
        category: categoryFilter,
        status: statusFilter,
      });
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        toast.error("Failed to fetch inventory products");
        return;
      }
      const data = await res.json();
      setProducts(data.products ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
      setTotalCount(data.pagination?.total ?? 0);
    } catch {
      toast.error("Unable to reach inventory service");
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, categoryFilter, statusFilter, search]);

  React.useEffect(() => {
    let active = true;
    const initialStatus = new URLSearchParams(window.location.search).get(
      "status"
    );
    Promise.all([
      fetch("/api/categories", { cache: "no-store" }),
      fetch("/api/suppliers", { cache: "no-store" }),
    ])
      .then(async ([catRes, supRes]) => {
        if (!active) return;
        if (initialStatus) setStatusFilter(initialStatus);
        if (catRes.ok) {
          const d = await catRes.json();
          setCategories(d.categories ?? []);
        }
        if (supRes.ok) {
          const d = await supRes.json();
          setSuppliers(d.suppliers ?? []);
        }
      })
      .catch(() => {
        // handled in product load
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
      sortBy,
      sortOrder,
      category: categoryFilter,
      status: statusFilter,
    });
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/products?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          toast.error("Failed to fetch inventory products");
          return;
        }
        const data = await res.json();
        if (!active) return;
        setProducts(data.products ?? []);
        setTotalPages(data.pagination?.totalPages ?? 1);
        setTotalCount(data.pagination?.total ?? 0);
      })
      .catch(() => {
        if (active) toast.error("Unable to reach inventory service");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, sortBy, sortOrder, categoryFilter, statusFilter, search]);

  function openCreateDialog() {
    setEditingProduct(null);
    reset({
      name: "",
      sku: "",
      description: "",
      imageUrl: "",
      category: categories[0]?._id ?? "",
      supplier: suppliers[0]?._id ?? "",
      price: 29.99,
      costPrice: 12.0,
      currentStock: 25,
      minStockLevel: 15,
      safetyStock: 10,
      unit: "units",
    });
    setFormOpen(true);
  }

  function openEditDialog(p: ProductDTO) {
    setEditingProduct(p);
    const catId =
      typeof p.category === "string" ? p.category : p.category?._id ?? "";
    const supId =
      typeof p.supplier === "string" ? p.supplier : p.supplier?._id ?? "";
    reset({
      name: p.name,
      sku: p.sku,
      description: p.description ?? "",
      imageUrl: p.imageUrl ?? "",
      category: catId,
      supplier: supId,
      price: p.price,
      costPrice: p.costPrice,
      currentStock: p.currentStock,
      minStockLevel: p.minStockLevel,
      safetyStock: p.safetyStock,
      unit: p.unit ?? "units",
    });
    setFormOpen(true);
  }

  async function onSubmit(values: ProductFormValues) {
    setSubmitting(true);
    try {
      const url = editingProduct
        ? `/api/products/${editingProduct._id}`
        : "/api/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save product");
        return;
      }
      toast.success(
        editingProduct
          ? "Product updated successfully"
          : "Product added to inventory"
      );
      setFormOpen(false);
      await fetchProducts();
    } catch {
      toast.error("Network error while saving product");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deletingProduct) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${deletingProduct._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete product");
        return;
      }
      toast.success(`${deletingProduct.name} removed`);
      setDeletingProduct(null);
      await fetchProducts();
    } catch {
      toast.error("Network error while deleting product");
    } finally {
      setSubmitting(false);
    }
  }

  function toggleSort(field: string) {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Inventory Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage SKUs, pricing, safety stock thresholds, and supplier mappings ({totalCount} products).
          </p>
        </div>

        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by product name or SKU..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={categoryFilter}
            onValueChange={(v) => {
              setCategoryFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full md:w-[200px]">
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

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full md:w-[170px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="IN_STOCK">In Stock</SelectItem>
              <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
              <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Product Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Product Catalog</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3 py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Package className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="font-medium">No matching products found</p>
              <p className="text-sm text-muted-foreground">
                Adjust your filters or add a new SKU to start tracking stock.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground"
                    >
                      Product <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("price")}
                      className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground"
                    >
                      Price <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("currentStock")}
                      className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground"
                    >
                      Stock <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const cat =
                    typeof p.category === "object" && p.category
                      ? p.category
                      : null;
                  const sup =
                    typeof p.supplier === "object" && p.supplier
                      ? p.supplier
                      : null;

                  return (
                    <TableRow key={p._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 shrink-0 rounded-lg border border-border bg-muted flex items-center justify-center overflow-hidden">
                            {p.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <Link
                              href={`/dashboard/inventory/${p._id}`}
                              className="font-medium hover:text-primary hover:underline"
                            >
                              {p.name}
                            </Link>
                            {p.isDemo && (
                              <Badge
                                variant="secondary"
                                className="ml-2 text-[10px]"
                              >
                                Demo
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                      <TableCell className="text-xs">
                        {cat?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {sup?.name ?? "—"}
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(p.price)}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold">{p.currentStock}</span>
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          / min {p.minStockLevel}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StockStatusBadge status={p.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            title="View Details"
                          >
                            <Link href={`/dashboard/inventory/${p._id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(p)}
                            title="Edit Product"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeletingProduct(p)}
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-border mt-4 text-sm">
              <span className="text-muted-foreground">
                Page {page} of {totalPages}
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
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Product Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? "Edit Product" : "Add New Product"}
            </DialogTitle>
            <DialogDescription>
              Configure SKU details, pricing, stock thresholds, and supplier mapping.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Product Name</Label>
                <Input id="name" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sku">SKU Code</Label>
                <Input id="sku" placeholder="EL-WM-101" {...register("sku")} />
                {errors.sku && (
                  <p className="text-xs text-destructive">{errors.sku.message}</p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={watchedCategory}
                  onValueChange={(v) => setValue("category", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && (
                  <p className="text-xs text-destructive">
                    {errors.category.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Supplier</Label>
                <Select
                  value={watchedSupplier}
                  onValueChange={(v) => setValue("supplier", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name} ({s.leadTimeDays}d lead)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.supplier && (
                  <p className="text-xs text-destructive">
                    {errors.supplier.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="price">Selling Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  {...register("price")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="costPrice">Cost Price ($)</Label>
                <Input
                  id="costPrice"
                  type="number"
                  step="0.01"
                  {...register("costPrice")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currentStock">Current Stock</Label>
                <Input
                  id="currentStock"
                  type="number"
                  {...register("currentStock")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="minStockLevel">Min Stock</Label>
                <Input
                  id="minStockLevel"
                  type="number"
                  {...register("minStockLevel")}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="safetyStock">Safety Stock</Label>
                <Input
                  id="safetyStock"
                  type="number"
                  {...register("safetyStock")}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="imageUrl">Product Image URL (Optional)</Label>
                <Input
                  id="imageUrl"
                  placeholder="https://... or leave blank"
                  {...register("imageUrl")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Brief product notes..."
                {...register("description")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingProduct ? "Save Changes" : "Create Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deletingProduct?.name}</strong> ({deletingProduct?.sku})?
              This also removes linked sales and transaction logs.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeletingProduct(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={submitting}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
