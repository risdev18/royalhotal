import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createWaiterRequest, ServiceError } from "@/lib/restaurant-service";

const reqSchema = z.object({
  restaurantId: z.string().min(1),
  sessionId: z.string().min(1),
  tableId: z.string().min(1),
  requestType: z.enum(["CALL_WAITER", "WATER", "CUTLERY", "ASSISTANCE", "BILL"]),
  message: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
    const created = createWaiterRequest(
      parsed.data.restaurantId,
      parsed.data.sessionId,
      parsed.data.tableId,
      parsed.data.requestType,
      parsed.data.message
    );
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to send request" }, { status: 500 });
  }
}
