import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { getDashboardSummary } from "@/services/dashboard-service";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const daysParam = Number(searchParams.get("days") ?? "90");
    const days = Number.isFinite(daysParam) && daysParam > 0 ? daysParam : 90;
    const categoryId = searchParams.get("categoryId") ?? "all";

    const summary = await getDashboardSummary({ days, categoryId });
    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error, "GET /api/dashboard");
  }
}
