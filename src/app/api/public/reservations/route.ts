import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_ID, ensureSeeded } from "@/lib/seed";
import { publishEvent } from "@/lib/events";

const reservationSchema = z.object({
  restaurantId: z.string().optional(),
  guestName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(25),
  reservationDate: z.string().min(8),
  reservationTime: z.string().min(3),
  guestsCount: z.number().int().min(1).max(30),
  specialRequests: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const parsed = reservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all required reservation fields", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const restaurantId = parsed.data.restaurantId || DEMO_RESTAURANT_ID;
    const id = `res_${crypto.randomBytes(6).toString("hex")}`;

    db.prepare(
      `INSERT INTO reservations (
        id, restaurant_id, guest_name, email, phone,
        reservation_date, reservation_time, guests_count, special_requests, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ENQUIRY')`
    ).run(
      id,
      restaurantId,
      parsed.data.guestName.trim(),
      parsed.data.email.trim(),
      parsed.data.phone.trim(),
      parsed.data.reservationDate,
      parsed.data.reservationTime,
      parsed.data.guestsCount,
      parsed.data.specialRequests?.trim() || null
    );

    publishEvent("RESERVATION_CREATED", restaurantId, { id });
    const created = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    return NextResponse.json({ reservation: created }, { status: 201 });
  } catch (err) {
    console.error("Reservation error:", err);
    return NextResponse.json({ error: "Failed to submit reservation" }, { status: 500 });
  }
}
