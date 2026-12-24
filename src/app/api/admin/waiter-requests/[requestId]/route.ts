import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";

const schema = z.object({
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "waiter"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { requestId } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(
    `UPDATE waiter_requests
     SET status = ?, resolved_at = CASE WHEN ? = 'RESOLVED' THEN datetime('now') ELSE resolved_at END
     WHERE id = ? AND restaurant_id = ?`
  ).run(parsed.data.status, parsed.data.status, requestId, session!.restaurantId);

  publishEvent("WAITER_REQUEST", session!.restaurantId, { id: requestId, status: parsed.data.status });
  const updated = db.prepare("SELECT * FROM waiter_requests WHERE id = ?").get(requestId);
  return NextResponse.json({ request: updated });
}
