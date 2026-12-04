import { NextRequest, NextResponse } from "next/server";
import { withOptionalTransaction } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { computeStockStatus } from "@/lib/utils";
import {
  InventoryTransaction,
  Notification,
  Product,
  RestockRecommendation,
} from "@/models";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid recommendation ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const action = body?.action as "apply" | "mark_ordered" | "dismiss";
    const customQty =
      typeof body?.quantity === "number" && body.quantity > 0
        ? Math.floor(body.quantity)
        : undefined;

    if (!["apply", "mark_ordered", "dismiss"].includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const outcome = await withOptionalTransaction(async (session) => {
      const rec = await RestockRecommendation.findById(id).session(session);
      if (!rec) {
        return { error: "Recommendation not found", status: 404 as const };
      }

      if (action === "dismiss") {
        rec.status = "dismissed";
        await rec.save({ session });
        return { rec, status: 200 as const };
      }

      if (action === "mark_ordered") {
        rec.status = "ordered";
        await rec.save({ session });
        return { rec, status: 200 as const };
      }

      // action === "apply": Receive restock quantity into inventory immediately
      const qtyToAdd = customQty ?? Math.max(1, rec.recommendedRestockQty);
      const product = await Product.findById(rec.product).session(session);
      if (!product) {
        return { error: "Linked product not found", status: 404 as const };
      }

      const previousStock = product.currentStock;
      const newStock = previousStock + qtyToAdd;
      product.currentStock = newStock;
      product.status = computeStockStatus(newStock, product.minStockLevel);
      await product.save({ session });

      await InventoryTransaction.create(
        [
          {
            product: product._id,
            supplier: product.supplier,
            type: "INBOUND",
            quantityChange: qtyToAdd,
            previousStock,
            newStock,
            unitCost: product.costPrice,
            reference: `RESTOCK-${String(rec._id).slice(-6).toUpperCase()}`,
            notes: `Applied AI restock recommendation (+${qtyToAdd} units)`,
            performedBy: auth.user.id,
            isDemo: false,
          },
        ],
        { session }
      );

      rec.currentStock = newStock;
      rec.recommendedRestockQty = 0;
      rec.priority = "Low";
      rec.status = "completed";
      await rec.save({ session });

      await Notification.create(
        [
          {
            title: `Restock Completed: ${product.name}`,
            message: `Added ${qtyToAdd} units to ${product.name} (${product.sku}). New stock: ${newStock} units.`,
            type: "RESTOCK",
            severity: "info",
            relatedProductId: product._id,
            isDemo: false,
          },
        ],
        { session }
      );

      return { rec, product, status: 200 as const };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json(outcome);
  } catch (error) {
    return handleApiError(error, "PATCH /api/restock/[id]");
  }
}
