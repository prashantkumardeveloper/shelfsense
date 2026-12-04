import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { slugify } from "@/lib/utils";
import { categorySchema } from "@/lib/validators";
import { Category, Product } from "@/models";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();
    const [categories, counts] = await Promise.all([
      Category.find({}).sort({ name: 1 }).lean(),
      Product.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const c of counts) {
      countMap.set(String(c._id), c.count);
    }

    return NextResponse.json({
      categories: categories.map((c) => ({
        ...c,
        _id: String(c._id),
        productCount: countMap.get(String(c._id)) ?? 0,
      })),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/categories");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "manager"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = categorySchema.parse(body);

    await connectDB();
    const category = await Category.create({
      name: parsed.name,
      slug: slugify(parsed.name),
      description: parsed.description,
      color: parsed.color,
      isDemo: false,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/categories");
  }
}
