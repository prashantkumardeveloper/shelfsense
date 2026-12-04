import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import {
  attachAuthCookie,
  hashPassword,
  requireApiAuth,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { passwordChangeSchema, settingsUpdateSchema } from "@/lib/validators";
import { User } from "@/models";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await connectDB();
    const user = await User.findById(auth.user.id).lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        businessName: user.businessName,
        currency: user.currency,
        businessAddress: user.businessAddress ?? "",
        defaultLowStockThreshold: user.defaultLowStockThreshold,
        notificationPreferences: user.notificationPreferences,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/settings");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = settingsUpdateSchema.parse(body);

    await connectDB();
    const user = await User.findByIdAndUpdate(auth.user.id, parsed, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      businessName: user.businessName,
    };

    const token = await signAuthToken(sessionUser);
    const response = NextResponse.json({
      message: "Settings updated successfully",
      profile: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        businessName: user.businessName,
        currency: user.currency,
        businessAddress: user.businessAddress ?? "",
        defaultLowStockThreshold: user.defaultLowStockThreshold,
        notificationPreferences: user.notificationPreferences,
      },
    });
    attachAuthCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error, "PATCH /api/settings");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = passwordChangeSchema.parse(body);

    await connectDB();
    const user = await User.findById(auth.user.id).select("+passwordHash");
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const matches = await verifyPassword(
      parsed.currentPassword,
      user.passwordHash
    );
    if (!matches) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    user.passwordHash = await hashPassword(parsed.newPassword);
    await user.save();

    return NextResponse.json({ message: "Password updated successfully" });
  } catch (error) {
    return handleApiError(error, "POST /api/settings");
  }
}
