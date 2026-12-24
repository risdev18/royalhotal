import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { ServiceError, submitOrder } from "@/lib/restaurant-service";

const orderSchema = z.object({
  restaurantId: z.string().min(1),
  tableId: z.string().min(1),
  sessionId: z.string().min(1),
  idempotencyKey: z.string().min(6),
  specialInstructions: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        variantId: z.string().optional(),
        addonIds: z.array(z.string()).optional(),
        removedIngredients: z.array(z.string()).optional(),
        specialInstructions: z.string().max(250).optional(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const staff = await getStaffSession();
    const placedBy = staff?.role === "waiter" ? "waiter" : staff ? "admin" : "customer";

    const result = submitOrder({
      ...parsed.data,
      placedBy,
    });

    return NextResponse.json(result, { status: result.idempotent ? 200 : 201 });
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("Order submit error:", err);
    return NextResponse.json({ error: "Failed to submit order" }, { status: 500 });
  }
}
