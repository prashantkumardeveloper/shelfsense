import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { supplierSchema } from "@/lib/validators";
import { InventoryTransaction, Product, Supplier } from "@/models";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const [suppliers, productCounts, purchaseStats] = await Promise.all([
      Supplier.find({}).sort({ name: 1 }).lean(),
      Product.aggregate([
        { $group: { _id: "$supplier", count: { $sum: 1 } } },
      ]),
      InventoryTransaction.aggregate([
        { $match: { type: "INBOUND", supplier: { $ne: null } } },
        {
          $group: {
            _id: "$supplier",
            totalOrders: { $sum: 1 },
            totalUnitsReceived: { $sum: "$quantityChange" },
          },
        },
      ]),
    ]);

    const prodCountMap = new Map<string, number>();
    for (const row of productCounts) {
      prodCountMap.set(String(row._id), row.count);
    }

    const purchaseMap = new Map<
      string,
      { totalOrders: number; totalUnitsReceived: number }
    >();
    for (const row of purchaseStats) {
      purchaseMap.set(String(row._id), {
        totalOrders: row.totalOrders,
        totalUnitsReceived: row.totalUnitsReceived,
      });
    }

    return NextResponse.json({
      suppliers: suppliers.map((s) => {
        const sid = String(s._id);
        const pStats = purchaseMap.get(sid);
        return {
          ...s,
          _id: sid,
          productCount: prodCountMap.get(sid) ?? 0,
          totalPurchaseOrders: pStats?.totalOrders ?? 0,
          totalUnitsReceived: pStats?.totalUnitsReceived ?? 0,
        };
      }),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/suppliers");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = supplierSchema.parse(body);

    await connectDB();
    const supplier = await Supplier.create({
      ...parsed,
      isDemo: false,
    });

    return NextResponse.json({ supplier }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/suppliers");
  }
}
