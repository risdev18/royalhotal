import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import {
  applyDiscountAndRecordPayment,
  closeTableSession,
  getSessionDetails,
  ServiceError,
} from "@/lib/restaurant-service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("PAY_OR_DISCOUNT"),
    discountAmount: z.number().min(0).optional(),
    discountReason: z.string().max(200).optional(),
    paymentAmount: z.number().positive().optional(),
    method: z.enum(["CASH", "CARD", "UPI", "ONLINE"]).optional(),
    referenceCode: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("CLOSE_SESSION"),
  }),
]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "waiter"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { sessionId } = await context.params;
  const details = getSessionDetails(sessionId, session!.restaurantId);
  if (!details) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json(details);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "waiter"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { sessionId } = await context.params;
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session action payload" }, { status: 400 });
    }

    if (parsed.data.action === "CLOSE_SESSION") {
      const res = closeTableSession(session!.restaurantId, sessionId, {
        id: session!.userId,
        role: session!.role,
      });
      return NextResponse.json(res);
    }

    const updated = applyDiscountAndRecordPayment(session!.restaurantId, sessionId, {
      discountAmount: parsed.data.discountAmount,
      discountReason: parsed.data.discountReason,
      paymentAmount: parsed.data.paymentAmount,
      method: parsed.data.method,
      referenceCode: parsed.data.referenceCode,
      actor: { id: session!.userId, name: session!.name, role: session!.role },
    });
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Session operation failed" }, { status: 500 });
  }
}
