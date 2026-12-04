import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validators";
import { User } from "@/models";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ email: parsed.email.toLowerCase() });

    if (user) {
      const code = crypto.randomInt(100000, 999999).toString();
      user.resetToken = code;
      user.resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      // In production, deliver `code` via an email provider (Resend/SendGrid/SES).
      // In non-production evaluation mode, surface a demo hint so QA can test the flow.
      return NextResponse.json({
        message:
          "If an account exists for that email, a 6-digit password reset code has been generated.",
        demoResetCode:
          process.env.NODE_ENV !== "production" ? code : undefined,
      });
    }

    return NextResponse.json({
      message:
        "If an account exists for that email, a 6-digit password reset code has been generated.",
    });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/forgot-password");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.parse(body);

    await connectDB();
    const user = await User.findOne({
      email: parsed.email.toLowerCase(),
    }).select("+resetToken +resetTokenExpiry");

    if (
      !user ||
      !user.resetToken ||
      !user.resetTokenExpiry ||
      user.resetToken !== parsed.token ||
      user.resetTokenExpiry.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "Invalid or expired password reset code" },
        { status: 400 }
      );
    }

    user.passwordHash = await hashPassword(parsed.newPassword);
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    return NextResponse.json({
      message: "Password has been reset successfully. You may now sign in.",
    });
  } catch (error) {
    return handleApiError(error, "PATCH /api/auth/forgot-password");
  }
}
