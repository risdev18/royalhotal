import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { updateOrderStatus } from "@/lib/restaurant-service";

const schema = z.object({
  restaurantId: z.string().min(1),
  orderId: z.string().min(1),
  status: z.enum(["PREPARING", "READY", "SERVED"]),
});

export async function POST(req: NextRequest) {
  ensureSeeded();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = getDb();
  const rest = db
    .prepare("SELECT is_demo FROM restaurants WHERE id = ?")
    .get(parsed.data.restaurantId) as { is_demo: number } | undefined;
  if (!rest || !rest.is_demo) {
    return NextResponse.json({ error: "Demo action disabled" }, { status: 403 });
  }

  const updated = updateOrderStatus(
    parsed.data.restaurantId,
    parsed.data.orderId,
    parsed.data.status,
    { role: "demo_owner" }
  );
  return NextResponse.json({ order: updated });
}
