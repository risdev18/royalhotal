import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import { ServiceError, updateOrderStatus } from "@/lib/restaurant-service";

const statusSchema = z.object({
  status: z.enum(["ACCEPTED", "PREPARING", "READY", "SERVED", "REJECTED", "CANCELLED"]),
  reason: z.string().max(300).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "kitchen", "waiter"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { orderId } = await context.params;
    const body = await req.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
    }

    const updated = updateOrderStatus(
      session!.restaurantId,
      orderId,
      parsed.data.status,
      { id: session!.userId, role: session!.role },
      parsed.data.reason
    );

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
