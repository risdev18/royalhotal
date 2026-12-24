import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/db";

const menuPatchSchema = z.object({
  itemId: z.string().min(1),
  isAvailable: z.boolean().optional(),
  price: z.number().nonnegative().optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "kitchen"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = menuPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid menu update" }, { status: 400 });
  }

  const db = getDb();
  if (typeof parsed.data.isAvailable === "boolean") {
    db.prepare(
      "UPDATE menu_items SET is_available = ? WHERE id = ? AND restaurant_id = ?"
    ).run(parsed.data.isAvailable ? 1 : 0, parsed.data.itemId, session!.restaurantId);
  }
  if (typeof parsed.data.price === "number") {
    db.prepare("UPDATE menu_items SET price = ? WHERE id = ? AND restaurant_id = ?").run(
      parsed.data.price,
      parsed.data.itemId,
      session!.restaurantId
    );
  }

  const updated = db
    .prepare("SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?")
    .get(parsed.data.itemId, session!.restaurantId);
  return NextResponse.json({ item: updated });
}
