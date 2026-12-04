import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { Product } from "@/models";
import { connectDB } from "@/lib/db";
import { seedDemoDatabase } from "@/services/seed-service";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const productCount = await Product.countDocuments();
    const session = await getSessionUser();

    let force = false;
    try {
      const body = await request.json();
      force = Boolean(body?.force);
    } catch {
      force = false;
    }

    // Allow unauthenticated bootstrap ONLY if the database has 0 products (first-run demo setup)
    if (productCount > 0) {
      if (!session || session.role !== "admin") {
        return NextResponse.json(
          { error: "Admin authentication required to re-seed database" },
          { status: 403 }
        );
      }
    }

    const summary = await seedDemoDatabase({ force });
    return NextResponse.json({
      message: "Demo database seeded successfully",
      summary,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/seed");
  }
}
