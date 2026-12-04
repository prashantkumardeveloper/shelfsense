import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, isValidObjectId } from "@/lib/api-error";
import { Notification } from "@/models";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();
    const notifications = await Notification.find({})
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = notifications.filter((n) => !n.read).length;

    return NextResponse.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/notifications");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const body = await request.json();
    await connectDB();

    if (body?.markAllRead) {
      await Notification.updateMany({ read: false }, { $set: { read: true } });
      return NextResponse.json({ message: "All notifications marked as read" });
    }

    if (body?.id && isValidObjectId(body.id)) {
      await Notification.findByIdAndUpdate(body.id, { read: true });
      return NextResponse.json({ message: "Notification marked as read" });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    return handleApiError(error, "PATCH /api/notifications");
  }
}
