import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_ID, ensureSeeded } from "@/lib/seed";
import { applyDiscountAndRecordPayment, ServiceError } from "@/lib/restaurant-service";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const phone = req.nextUrl.searchParams.get("phone")?.replace(/\s+/g, "") || "";
  if (phone.length < 7) {
    return NextResponse.json({ account: null });
  }
  const db = getDb();
  const account = db
    .prepare("SELECT * FROM loyalty_accounts WHERE phone = ?")
    .get(phone);
  return NextResponse.json({
    account: account ? JSON.parse(JSON.stringify(account)) : null,
  });
}

const settleSchema = z.object({
  restaurantId: z.string().min(1),
  sessionId: z.string().min(1),
  method: z.enum(["UPI", "CASH", "CARD"]),
  phone: z.string().min(7).max(20).optional(),
  guestName: z.string().max(100).optional(),
  redeemPoints: z.boolean().optional(),
  referenceCode: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const parsed = settleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment details" }, { status: 400 });
    }

    const db = getDb();
    const rid = parsed.data.restaurantId || DEMO_RESTAURANT_ID;
    const cleanPhone = parsed.data.phone?.replace(/\s+/g, "");

    const invoice = db
      .prepare("SELECT * FROM invoices WHERE session_id = ? AND restaurant_id = ?")
      .get(parsed.data.sessionId, rid) as Record<string, unknown> | undefined;
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    let discountToApply = Number(invoice.discount_amount || 0);
    let redeemedPts = 0;

    if (cleanPhone && parsed.data.redeemPoints) {
      const acct = db
        .prepare("SELECT * FROM loyalty_accounts WHERE phone = ?")
        .get(cleanPhone) as { points_balance: number } | undefined;
      if (acct && acct.points_balance > 0) {
        const maxUsable = Math.min(acct.points_balance, Math.floor(Number(invoice.subtotal)));
        redeemedPts = maxUsable;
        discountToApply = maxUsable;
      }
    }

    // Apply discount first if redeeming points
    if (redeemedPts > 0) {
      applyDiscountAndRecordPayment(rid, parsed.data.sessionId, {
        discountAmount: discountToApply,
        discountReason: `Royal Loyalty Points (${redeemedPts} pts)`,
        actor: { name: "Royal Loyalty", role: "customer" },
      });
    }

    const refreshedInv = db
      .prepare("SELECT * FROM invoices WHERE session_id = ? AND restaurant_id = ?")
      .get(parsed.data.sessionId, rid) as { total_amount: number; paid_amount: number };

    const amountDue = Math.max(
      0,
      Math.round((refreshedInv.total_amount - refreshedInv.paid_amount) * 100) / 100
    );

    const updated = applyDiscountAndRecordPayment(rid, parsed.data.sessionId, {
      paymentAmount: amountDue > 0 ? amountDue : undefined,
      method: parsed.data.method,
      referenceCode:
        parsed.data.referenceCode ||
        `${parsed.data.method}-${Date.now().toString().slice(-6)}`,
      actor: {
        name: parsed.data.method === "CASH" ? "Owner (Cash Confirmed)" : "Guest Self-Pay",
        role: parsed.data.method === "CASH" ? "owner" : "customer",
      },
    });

    let earnedPts = 0;
    let newBalance = 0;
    if (cleanPhone) {
      earnedPts = Math.max(10, Math.floor(refreshedInv.total_amount * 0.1));
      const existing = db
        .prepare("SELECT * FROM loyalty_accounts WHERE phone = ?")
        .get(cleanPhone) as { points_balance: number; total_visits: number } | undefined;

      if (existing) {
        newBalance = Math.max(0, existing.points_balance - redeemedPts + earnedPts);
        db.prepare(
          `UPDATE loyalty_accounts
           SET points_balance = ?, total_visits = total_visits + 1,
               guest_name = COALESCE(?, guest_name), updated_at = datetime('now')
           WHERE phone = ?`
        ).run(newBalance, parsed.data.guestName || null, cleanPhone);
      } else {
        newBalance = earnedPts;
        db.prepare(
          `INSERT INTO loyalty_accounts (phone, restaurant_id, guest_name, points_balance, total_visits)
           VALUES (?, ?, ?, ?, 1)`
        ).run(cleanPhone, rid, parsed.data.guestName || "Royal Guest", newBalance);
      }
    }

    return NextResponse.json({
      ok: true,
      session: updated,
      loyalty: cleanPhone
        ? { phone: cleanPhone, redeemedPts, earnedPts, newBalance }
        : null,
    });
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Royal settle error:", err);
    return NextResponse.json({ error: "Payment processing failed" }, { status: 500 });
  }
}
