import { NextRequest, NextResponse } from "next/server";
import { connectDB, withOptionalTransaction } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { computeStockStatus, escapeRegex } from "@/lib/utils";
import { saleSchema } from "@/lib/validators";
import { InventoryTransaction, Notification, Product, Sale } from "@/models";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const productId = searchParams.get("productId") ?? "all";
    const channel = searchParams.get("channel") ?? "all";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "25") || 25)
    );

    const query: Record<string, unknown> = {};

    if (productId && productId !== "all" && isValidObjectId(productId)) {
      query.product = productId;
    }
    if (channel && channel !== "all") {
      query.channel = channel;
    }
    if (from || to) {
      const dateFilter: Record<string, Date> = {};
      if (from) dateFilter.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setUTCHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      query.soldAt = dateFilter;
    }
    if (search) {
      const safe = escapeRegex(search);
      const matchedProducts = await Product.find({
        $or: [
          { name: { $regex: safe, $options: "i" } },
          { sku: { $regex: safe, $options: "i" } },
        ],
      })
        .select("_id")
        .lean();
      const matchedIds = matchedProducts.map((p) => p._id);
      query.$or = [
        { product: { $in: matchedIds } },
        { customerName: { $regex: safe, $options: "i" } },
      ];
    }

    const [sales, total, aggSummary, productBreakdown] = await Promise.all([
      Sale.find(query)
        .populate("product", "name sku currentStock category")
        .sort({ soldAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Sale.countDocuments(query),
      Sale.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" },
            totalUnits: { $sum: "$quantity" },
            totalOrders: { $sum: 1 },
          },
        },
      ]),
      Sale.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$product",
            unitsSold: { $sum: "$quantity" },
            revenue: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "productInfo",
          },
        },
        { $unwind: "$productInfo" },
        {
          $project: {
            productId: { $toString: "$_id" },
            name: "$productInfo.name",
            sku: "$productInfo.sku",
            unitsSold: 1,
            revenue: { $round: ["$revenue", 2] },
            orderCount: 1,
          },
        },
      ]),
    ]);

    const stats = aggSummary[0] ?? {
      totalRevenue: 0,
      totalUnits: 0,
      totalOrders: 0,
    };

    return NextResponse.json({
      sales,
      summary: {
        totalRevenue: Number((stats.totalRevenue ?? 0).toFixed(2)),
        totalUnits: stats.totalUnits ?? 0,
        totalOrders: stats.totalOrders ?? 0,
      },
      productBreakdown,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/sales");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = saleSchema.parse(body);

    if (!isValidObjectId(parsed.product)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const outcome = await withOptionalTransaction(async (session) => {
      const product = await Product.findById(parsed.product).session(session);
      if (!product) {
        return { error: "Product not found", status: 404 as const };
      }

      if (product.currentStock < parsed.quantity) {
        return {
          error: `Insufficient inventory for ${product.name}. Available stock: ${product.currentStock} units.`,
          status: 400 as const,
        };
      }

      const unitPrice = parsed.unitPrice ?? product.price;
      const totalAmount = Number((unitPrice * parsed.quantity).toFixed(2));
      const previousStock = product.currentStock;
      const newStock = previousStock - parsed.quantity;
      const nextStatus = computeStockStatus(newStock, product.minStockLevel);

      product.currentStock = newStock;
      product.status = nextStatus;
      await product.save({ session });

      const [sale] = await Sale.create(
        [
          {
            product: product._id,
            quantity: parsed.quantity,
            unitPrice,
            totalAmount,
            channel: parsed.channel,
            customerName: parsed.customerName || "Retail Customer",
            soldAt: parsed.soldAt ? new Date(parsed.soldAt) : new Date(),
            notes: parsed.notes,
            recordedBy: auth.user.id,
            isDemo: false,
          },
        ],
        { session }
      );

      await InventoryTransaction.create(
        [
          {
            product: product._id,
            type: "OUTBOUND",
            quantityChange: -parsed.quantity,
            previousStock,
            newStock,
            reference: `SALE-${String(sale._id).slice(-6).toUpperCase()}`,
            notes: `Recorded ${parsed.quantity} unit(s) sold via ${parsed.channel}`,
            performedBy: auth.user.id,
            isDemo: false,
          },
        ],
        { session }
      );

      if (nextStatus === "OUT_OF_STOCK" || nextStatus === "LOW_STOCK") {
        await Notification.create(
          [
            {
              title:
                nextStatus === "OUT_OF_STOCK"
                  ? `Out of Stock: ${product.name}`
                  : `Low Stock Alert: ${product.name}`,
              message: `Sale of ${parsed.quantity} units brought ${product.name} (${product.sku}) to ${newStock} units remaining.`,
              type:
                nextStatus === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : "LOW_STOCK",
              severity:
                nextStatus === "OUT_OF_STOCK" ? "critical" : "warning",
              relatedProductId: product._id,
              isDemo: false,
            },
          ],
          { session }
        );
      }

      return { sale, product, status: 201 as const };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    const populatedSale = await Sale.findById(outcome.sale._id)
      .populate("product", "name sku currentStock status")
      .lean();

    return NextResponse.json(
      {
        sale: populatedSale,
        updatedStock: outcome.product.currentStock,
        updatedStatus: outcome.product.status,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/sales");
  }
}
