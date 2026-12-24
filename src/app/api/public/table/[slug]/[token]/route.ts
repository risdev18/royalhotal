import { NextRequest, NextResponse } from "next/server";
import { resolveTableByToken, ServiceError } from "@/lib/restaurant-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string; token: string }> }
) {
  try {
    const { slug, token } = await context.params;
    const data = resolveTableByToken(slug, token);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("Resolve table error:", err);
    return NextResponse.json({ error: "Failed to load table menu" }, { status: 500 });
  }
}
