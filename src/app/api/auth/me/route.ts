import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { User } from "@/models";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  await connectDB();
  const user = await User.findById(session.id).lean();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      businessName: user.businessName,
      currency: user.currency,
      businessAddress: user.businessAddress,
      defaultLowStockThreshold: user.defaultLowStockThreshold,
      notificationPreferences: user.notificationPreferences,
    },
  });
}
