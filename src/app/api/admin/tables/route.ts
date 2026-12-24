import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { generateQrToken } from "@/lib/seed";
import { regenerateTableToken, ServiceError } from "@/lib/restaurant-service";

const tablePatchSchema = z.object({
  tableId: z.string().min(1),
  action: z.enum(["REGENERATE_QR", "TOGGLE_ACTIVE", "UPDATE"]),
  label: z.string().min(1).max(60).optional(),
  capacity: z.number().int().min(1).max(24).optional(),
  zone: z.string().min(1).max(60).optional(),
  isActive: z.boolean().optional(),
});

const tableCreateSchema = z.object({
  tableNumber: z.number().int().min(1).max(200),
  label: z.string().min(1).max(60),
  capacity: z.number().int().min(1).max(24),
  zone: z.string().min(1).max(60),
});

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = tableCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid table payload" }, { status: 400 });
    }
    const db = getDb();
    const id = `tbl_${crypto.randomBytes(6).toString("hex")}`;
    db.prepare(
      `INSERT INTO dining_tables (id, restaurant_id, table_number, label, capacity, zone, qr_token, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      id,
      session!.restaurantId,
      parsed.data.tableNumber,
      parsed.data.label,
      parsed.data.capacity,
      parsed.data.zone,
      generateQrToken()
    );
    const created = db.prepare("SELECT * FROM dining_tables WHERE id = ?").get(id);
    return NextResponse.json({ table: created }, { status: 201 });
  } catch (err) {
    console.error("Create table error:", err);
    return NextResponse.json({ error: "Table number already exists or invalid" }, { status: 409 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = tablePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const db = getDb();
    const { tableId, action } = parsed.data;

    if (action === "REGENERATE_QR") {
      const table = regenerateTableToken(session!.restaurantId, tableId);
      return NextResponse.json({ table });
    }
    if (action === "TOGGLE_ACTIVE") {
      db.prepare(
        "UPDATE dining_tables SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ? AND restaurant_id = ?"
      ).run(tableId, session!.restaurantId);
    } else if (action === "UPDATE") {
      db.prepare(
        `UPDATE dining_tables
         SET label = COALESCE(?, label),
             capacity = COALESCE(?, capacity),
             zone = COALESCE(?, zone)
         WHERE id = ? AND restaurant_id = ?`
      ).run(
        parsed.data.label || null,
        parsed.data.capacity || null,
        parsed.data.zone || null,
        tableId,
        session!.restaurantId
      );
    }
    const table = db
      .prepare("SELECT * FROM dining_tables WHERE id = ? AND restaurant_id = ?")
      .get(tableId, session!.restaurantId);
    return NextResponse.json({ table });
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update table" }, { status: 500 });
  }
}
