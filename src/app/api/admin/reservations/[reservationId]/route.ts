import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/db";

const schema = z.object({
  status: z.enum(["ENQUIRY", "CONFIRMED", "CANCELLED", "COMPLETED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ reservationId: string }> }
) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { reservationId } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const db = getDb();
  db.prepare("UPDATE reservations SET status = ? WHERE id = ? AND restaurant_id = ?").run(
    parsed.data.status,
    reservationId,
    session!.restaurantId
  );
  const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId);
  return NextResponse.json({ reservation: updated });
}
