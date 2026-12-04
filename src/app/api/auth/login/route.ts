import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import {
  attachAuthCookie,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { loginSchema } from "@/lib/validators";
import { User } from "@/models";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    await connectDB();

    const user = await User.findOne({
      email: parsed.email.toLowerCase(),
    }).select("+passwordHash");

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      businessName: user.businessName,
    };

    const token = await signAuthToken(sessionUser);
    const response = NextResponse.json({
      user: sessionUser,
      message: "Signed in successfully",
    });
    attachAuthCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/login");
  }
}
