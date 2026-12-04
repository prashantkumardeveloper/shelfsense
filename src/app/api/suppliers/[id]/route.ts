import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { supplierUpdateSchema } from "@/lib/validators";
import { InventoryTransaction, Product, Supplier } from "@/models";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const supplier = await Supplier.findById(id).lean();
    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 404 }
      );
    }

    const [products, purchaseHistory] = await Promise.all([
      Product.find({ supplier: id })
        .populate("category", "name color")
        .sort({ name: 1 })
        .lean(),
      InventoryTransaction.find({ supplier: id, type: "INBOUND" })
        .populate("product", "name sku")
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
    ]);

    return NextResponse.json({ supplier, products, purchaseHistory });
  } catch (error) {
    return handleApiError(error, "GET /api/suppliers/[id]");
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
      return NextResponse.json(
        { error: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = supplierUpdateSchema.parse(body);

    await connectDB();
    const supplier = await Supplier.findByIdAndUpdate(id, parsed, {
      new: true,
      runValidators: true,
    }).lean();

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ supplier });
  } catch (error) {
    return handleApiError(error, "PATCH /api/suppliers/[id]");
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
      return NextResponse.json(
        { error: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const linkedProducts = await Product.countDocuments({ supplier: id });
    if (linkedProducts > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete supplier because ${linkedProducts} product(s) are currently assigned to them. Reassign those products first.`,
        },
        { status: 409 }
      );
    }

    const deleted = await Supplier.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Supplier deleted successfully" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/suppliers/[id]");
  }
}
