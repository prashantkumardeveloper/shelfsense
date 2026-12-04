import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(error: unknown, context: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? "Validation failed",
        details: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json(
      { error: "Invalid resource identifier format" },
      { status: 400 }
    );
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const firstMsg = Object.values(error.errors)[0]?.message ?? "Invalid data";
    return NextResponse.json({ error: firstMsg }, { status: 400 });
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  ) {
    return NextResponse.json(
      { error: "A record with this unique value already exists" },
      { status: 409 }
    );
  }

  console.error(`[API Error - ${context}]:`, error);
  return NextResponse.json(
    { error: "An unexpected server error occurred" },
    { status: 500 }
  );
}

export function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}
