import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { computeStockStatus } from "@/lib/utils";
import { productUpdateSchema } from "@/lib/validators";
import {
  InventoryTransaction,
  Product,
  RestockRecommendation,
  Sale,
} from "@/models";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    await connectDB();

    const product = await Product.findById(id)
      .populate("category", "name slug color")
      .populate("supplier", "name contactName email phone leadTimeDays")
      .lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const [transactions, recentSales, recommendation] = await Promise.all([
      InventoryTransaction.find({ product: id })
        .populate("supplier", "name")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Sale.find({ product: id }).sort({ soldAt: -1 }).limit(20).lean(),
      RestockRecommendation.findOne({ product: id }).lean(),
    ]);

    return NextResponse.json({
      product,
      transactions,
      recentSales,
      recommendation,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/products/[id]");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = productUpdateSchema.parse(body);

    await connectDB();

    const existing = await Product.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const prevStock = existing.currentStock;
    Object.assign(existing, parsed);
    existing.status = computeStockStatus(
      existing.currentStock,
      existing.minStockLevel
    );
    await existing.save();

    if (
      parsed.currentStock !== undefined &&
      parsed.currentStock !== prevStock
    ) {
      const diff = parsed.currentStock - prevStock;
      await InventoryTransaction.create({
        product: existing._id,
        supplier: diff > 0 ? existing.supplier : null,
        type: "ADJUSTMENT",
        quantityChange: diff,
        previousStock: prevStock,
        newStock: existing.currentStock,
        reference: "MANUAL-EDIT",
        notes: "Stock adjusted via product update",
        performedBy: auth.user.id,
        isDemo: false,
      });
    }

    const populated = await Product.findById(id)
      .populate("category", "name slug color")
      .populate("supplier", "name contactName email phone leadTimeDays")
      .lean();

    return NextResponse.json({ product: populated });
  } catch (error) {
    return handleApiError(error, "PATCH /api/products/[id]");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    await connectDB();
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await Promise.all([
      RestockRecommendation.deleteMany({ product: id }),
      InventoryTransaction.deleteMany({ product: id }),
      Sale.deleteMany({ product: id }),
    ]);

    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/products/[id]");
  }
}
