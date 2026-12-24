import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { updateOrderStatus } from "@/lib/restaurant-service";

const schema = z.object({
  restaurantId: z.string().min(1),
  orderId: z.string().min(1),
});

const NEXT_STATUS: Record<string, "ACCEPTED" | "PREPARING" | "READY" | "SERVED"> = {
  NEW: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
};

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
    return NextResponse.json({ error: "Demo simulation disabled" }, { status: 403 });
  }

  const order = db
    .prepare("SELECT status FROM orders WHERE id = ? AND restaurant_id = ?")
    .get(parsed.data.orderId, parsed.data.restaurantId) as { status: string } | undefined;

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const next = NEXT_STATUS[order.status];
  if (!next) {
    return NextResponse.json({ order });
  }

  const updated = updateOrderStatus(
    parsed.data.restaurantId,
    parsed.data.orderId,
    next,
    { role: "demo_kitchen" }
  );

  return NextResponse.json({ order: updated });
}
