import { NextRequest, NextResponse } from "next/server";
import { withOptionalTransaction } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { computeStockStatus } from "@/lib/utils";
import { stockAdjustmentSchema } from "@/lib/validators";
import { InventoryTransaction, Notification, Product } from "@/models";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin", "manager", "staff"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = stockAdjustmentSchema.parse(body);

    const result = await withOptionalTransaction(async (session) => {
      const product = await Product.findById(id).session(session);
      if (!product) {
        return { error: "Product not found", status: 404 as const };
      }

      const previousStock = product.currentStock;
      let delta = parsed.quantity;
      if (parsed.type === "OUTBOUND") {
        delta = -parsed.quantity;
      }

      const newStock =
        parsed.type === "ADJUSTMENT"
          ? parsed.quantity
          : previousStock + delta;

      if (newStock < 0) {
        return {
          error: `Insufficient stock. Available: ${previousStock} units`,
          status: 400 as const,
        };
      }

      const actualChange = newStock - previousStock;
      product.currentStock = newStock;
      product.status = computeStockStatus(newStock, product.minStockLevel);
      await product.save({ session });

      await InventoryTransaction.create(
        [
          {
            product: product._id,
            supplier: parsed.type === "INBOUND" ? product.supplier : null,
            type: parsed.type,
            quantityChange: actualChange,
            previousStock,
            newStock,
            unitCost: parsed.unitCost ?? product.costPrice,
            reference: parsed.reference || `${parsed.type}-${Date.now()}`,
            notes: parsed.notes || `Stock ${parsed.type.toLowerCase()}`,
            performedBy: auth.user.id,
            isDemo: false,
          },
        ],
        { session }
      );

      if (product.status !== "IN_STOCK") {
        await Notification.create(
          [
            {
              title:
                product.status === "OUT_OF_STOCK"
                  ? `Out of Stock: ${product.name}`
                  : `Low Stock Alert: ${product.name}`,
              message: `Stock updated to ${newStock} units (minimum ${product.minStockLevel}).`,
              type:
                product.status === "OUT_OF_STOCK"
                  ? "OUT_OF_STOCK"
                  : "LOW_STOCK",
              severity:
                product.status === "OUT_OF_STOCK" ? "critical" : "warning",
              relatedProductId: product._id,
              isDemo: false,
            },
          ],
          { session }
        );
      }

      return { product, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ product: result.product });
  } catch (error) {
    return handleApiError(error, "POST /api/products/[id]/adjust");
  }
}
