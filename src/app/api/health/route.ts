import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

export async function GET() {
  try {
    await connectDB();
    const state = mongoose.connection.readyState;
    return NextResponse.json({
      status: state === 1 ? "healthy" : "degraded",
      database: state === 1 ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message: err instanceof Error ? err.message : "Database check failed",
      },
      { status: 503 }
    );
  }
}
