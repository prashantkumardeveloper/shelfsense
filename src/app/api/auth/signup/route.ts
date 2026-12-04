import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import {
  attachAuthCookie,
  hashPassword,
  signAuthToken,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { signupSchema } from "@/lib/validators";
import { User } from "@/models";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = signupSchema.parse(body);

    await connectDB();

    const existing = await User.findOne({
      email: parsed.email.toLowerCase(),
    }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await User.create({
      name: parsed.name,
      email: parsed.email.toLowerCase(),
      passwordHash,
      role: parsed.role ?? "admin",
      businessName: parsed.businessName || "My Retail Store",
      lastLoginAt: new Date(),
    });

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      businessName: user.businessName,
    };

    const token = await signAuthToken(sessionUser);
    const response = NextResponse.json(
      { user: sessionUser, message: "Account created successfully" },
      { status: 201 }
    );
    attachAuthCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/signup");
  }
}
