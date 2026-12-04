import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { computeStockStatus, escapeRegex } from "@/lib/utils";
import { productSchema } from "@/lib/validators";
import { InventoryTransaction, Notification, Product } from "@/models";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const category = searchParams.get("category") ?? "all";
    const status = searchParams.get("status") ?? "all";
    const supplier = searchParams.get("supplier") ?? "all";
    const sortBy = searchParams.get("sortBy") ?? "updatedAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "20") || 20)
    );

    const query: Record<string, unknown> = {};

    if (search) {
      const safe = escapeRegex(search);
      query.$or = [
        { name: { $regex: safe, $options: "i" } },
        { sku: { $regex: safe, $options: "i" } },
        { description: { $regex: safe, $options: "i" } },
      ];
    }

    if (category && category !== "all") {
      query.category = category;
    }
    if (status && status !== "all") {
      query.status = status;
    }
    if (supplier && supplier !== "all") {
      query.supplier = supplier;
    }

    const allowedSorts: Record<string, string> = {
      name: "name",
      sku: "sku",
      price: "price",
      currentStock: "currentStock",
      status: "status",
      updatedAt: "updatedAt",
    };
    const sortField = allowedSorts[sortBy] ?? "updatedAt";

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("category", "name slug color")
        .populate("supplier", "name contactName email phone leadTimeDays")
        .sort({ [sortField]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/products");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = productSchema.parse(body);

    await connectDB();

    const status = computeStockStatus(parsed.currentStock, parsed.minStockLevel);
    const product = await Product.create({
      ...parsed,
      status,
      isDemo: false,
    });

    if (parsed.currentStock > 0) {
      await InventoryTransaction.create({
        product: product._id,
        supplier: parsed.supplier,
        type: "INBOUND",
        quantityChange: parsed.currentStock,
        previousStock: 0,
        newStock: parsed.currentStock,
        unitCost: parsed.costPrice,
        reference: "INITIAL-STOCK",
        notes: "Initial stock recorded on product creation",
        performedBy: auth.user.id,
        isDemo: false,
      });
    }

    if (status !== "IN_STOCK") {
      await Notification.create({
        title:
          status === "OUT_OF_STOCK"
            ? `Out of Stock: ${product.name}`
            : `Low Stock: ${product.name}`,
        message: `${product.name} (${product.sku}) created with ${product.currentStock} units (minimum ${product.minStockLevel}).`,
        type: status === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : "LOW_STOCK",
        severity: status === "OUT_OF_STOCK" ? "critical" : "warning",
        relatedProductId: product._id,
        isDemo: false,
      });
    }

    const populated = await Product.findById(product._id)
      .populate("category", "name slug color")
      .populate("supplier", "name contactName email phone leadTimeDays")
      .lean();

    return NextResponse.json({ product: populated }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/products");
  }
}
