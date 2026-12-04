"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Clock,
  Eye,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  Truck,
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
import { supplierSchema } from "@/lib/validators";
import type { InventoryTransactionDTO, ProductDTO, SupplierDTO } from "@/types";
import type { z } from "zod";

type SupplierFormValues = z.input<typeof supplierSchema>;

interface ExtendedSupplier extends SupplierDTO {
  totalPurchaseOrders?: number;
  totalUnitsReceived?: number;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = React.useState<ExtendedSupplier[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ExtendedSupplier | null>(null);
  const [deleting, setDeleting] = React.useState<ExtendedSupplier | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [inspectOpen, setInspectOpen] = React.useState(false);
  const [inspectLoading, setInspectLoading] = React.useState(false);
  const [inspectedSupplier, setInspectedSupplier] =
    React.useState<ExtendedSupplier | null>(null);
  const [mappedProducts, setMappedProducts] = React.useState<ProductDTO[]>([]);
  const [purchaseHistory, setPurchaseHistory] = React.useState<
    InventoryTransactionDTO[]
  >([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "",
      contactName: "",
      email: "",
      phone: "",
      address: "",
      leadTimeDays: 5,
      rating: 4.5,
      notes: "",
    },
  });

  const loadSuppliers = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/suppliers", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data.suppliers ?? []);
      } else {
        toast.error("Failed to fetch suppliers");
      }
    } catch {
      toast.error("Unable to reach suppliers service");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/suppliers", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (active) setSuppliers(data.suppliers ?? []);
        } else {
          toast.error("Failed to fetch suppliers");
        }
      })
      .catch(() => {
        if (active) toast.error("Unable to reach suppliers service");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    reset({
      name: "",
      contactName: "",
      email: "",
      phone: "",
      address: "",
      leadTimeDays: 5,
      rating: 4.5,
      notes: "",
    });
    setFormOpen(true);
  }

  function openEdit(s: ExtendedSupplier) {
    setEditing(s);
    reset({
      name: s.name,
      contactName: s.contactName,
      email: s.email,
      phone: s.phone,
      address: s.address ?? "",
      leadTimeDays: s.leadTimeDays,
      rating: s.rating ?? 4.5,
      notes: s.notes ?? "",
    });
    setFormOpen(true);
  }

  async function inspectSupplier(s: ExtendedSupplier) {
    setInspectedSupplier(s);
    setInspectOpen(true);
    setInspectLoading(true);
    try {
      const res = await fetch(`/api/suppliers/${s._id}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setMappedProducts(json.products ?? []);
        setPurchaseHistory(json.purchaseHistory ?? []);
      }
    } catch {
      toast.error("Failed to load supplier mapping");
    } finally {
      setInspectLoading(false);
    }
  }

  async function onSubmit(values: SupplierFormValues) {
    setSubmitting(true);
    try {
      const url = editing ? `/api/suppliers/${editing._id}` : "/api/suppliers";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not save supplier");
        return;
      }
      toast.success(editing ? "Supplier updated" : "Supplier added");
      setFormOpen(false);
      await loadSuppliers();
    } catch {
      toast.error("Network error saving supplier");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/suppliers/${deleting._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Delete failed");
        return;
      }
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      await loadSuppliers();
    } catch {
      toast.error("Network error deleting supplier");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Supplier Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage vendor contacts, lead times, mapped products, and inbound purchase history.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Supplier
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : suppliers.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No suppliers found. Add your first vendor to map products and lead times.
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s) => (
            <Card key={s._id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Truck className="h-4 w-4 text-primary shrink-0" />
                      {s.name}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Contact: {s.contactName}
                    </CardDescription>
                  </div>
                  <Badge variant="info" className="shrink-0">
                    <Clock className="h-3 w-3" />
                    {s.leadTimeDays}d lead
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-xs">
                <div className="space-y-1.5 text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    <span className="truncate">{s.email}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    <span>{s.phone}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2.5 text-center">
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Products
                    </span>
                    <strong className="text-sm">{s.productCount ?? 0}</strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Orders
                    </span>
                    <strong className="text-sm">
                      {s.totalPurchaseOrders ?? 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Rating
                    </span>
                    <strong className="text-sm inline-flex items-center gap-0.5">
                      <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                      {(s.rating ?? 4.5).toFixed(1)}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => inspectSupplier(s)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Products &amp; History
                  </Button>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(s)}
                      title="Edit Supplier"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleting(s)}
                      title="Delete Supplier"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Supplier" : "Add New Supplier"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="supName">Supplier Name</Label>
                <Input id="supName" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactName">Contact Person</Label>
                <Input id="contactName" {...register("contactName")} />
                {errors.contactName && (
                  <p className="text-xs text-destructive">
                    {errors.contactName.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="supEmail">Email</Label>
                <Input id="supEmail" type="email" {...register("email")} />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supPhone">Phone</Label>
                <Input id="supPhone" {...register("phone")} />
                {errors.phone && (
                  <p className="text-xs text-destructive">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="leadTimeDays">Lead Time (Days)</Label>
                <Input
                  id="leadTimeDays"
                  type="number"
                  min={1}
                  {...register("leadTimeDays")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rating">Rating (1-5)</Label>
                <Input
                  id="rating"
                  type="number"
                  step="0.1"
                  min={1}
                  max={5}
                  {...register("rating")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input id="address" {...register("address")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Input id="notes" {...register("notes")} />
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
                {editing ? "Save Changes" : "Create Supplier"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Supplier</DialogTitle>
            <DialogDescription>
              Confirm removal of <strong>{deleting?.name}</strong>. Suppliers
              with linked products must be reassigned first.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={submitting}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inspect Supplier Mapping & Purchase History Modal */}
      <Dialog open={inspectOpen} onOpenChange={setInspectOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{inspectedSupplier?.name}</DialogTitle>
            <DialogDescription>
              Mapped retail products and inbound purchase delivery history
            </DialogDescription>
          </DialogHeader>

          {inspectLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold mb-2">
                  Mapped Products ({mappedProducts.length})
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Cost Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mappedProducts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No products mapped to this supplier.
                        </TableCell>
                      </TableRow>
                    ) : (
                      mappedProducts.map((p) => (
                        <TableRow key={p._id}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                          <TableCell>{p.currentStock}</TableCell>
                          <TableCell>{formatCurrency(p.costPrice)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">
                  Purchase Delivery History ({purchaseHistory.length})
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Qty Received</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchaseHistory.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No inbound deliveries recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      purchaseHistory.slice(0, 10).map((tx) => {
                        const prod =
                          typeof tx.product === "object" && tx.product
                            ? tx.product
                            : null;
                        return (
                          <TableRow key={tx._id}>
                            <TableCell className="text-xs">
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {tx.reference || "—"}
                            </TableCell>
                            <TableCell>{prod?.name ?? "Product"}</TableCell>
                            <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                              +{tx.quantityChange}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
