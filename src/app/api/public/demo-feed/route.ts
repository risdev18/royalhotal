import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_ID, ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureSeeded();
  const db = getDb();

  const orders = db
    .prepare(
      `SELECT o.id, o.session_id, o.order_number, o.batch_number, o.status, o.total_amount, o.created_at, o.placed_by,
              t.table_number, t.label as table_label, t.zone as table_zone
       FROM orders o
       JOIN dining_tables t ON t.id = o.table_id
       WHERE o.restaurant_id = ?
       ORDER BY o.created_at DESC
       LIMIT 30`
    )
    .all(DEMO_RESTAURANT_ID) as Record<string, unknown>[];

  const orderItems = db
    .prepare(
      `SELECT oi.order_id, oi.item_name, oi.quantity, oi.variant_name, oi.line_total
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.restaurant_id = ?`
    )
    .all(DEMO_RESTAURANT_ID) as Record<string, unknown>[];

  const itemsByOrder = new Map<string, Record<string, unknown>[]>();
  for (const oi of orderItems) {
    const k = String(oi.order_id);
    if (!itemsByOrder.has(k)) itemsByOrder.set(k, []);
    itemsByOrder.get(k)!.push(oi);
  }

  const enrichedOrders: Record<string, unknown>[] = orders.map((o) => ({
    ...o,
    items: itemsByOrder.get(String(o.id)) || [],
  }));

  // Consolidated active table sessions & invoices (all batches merged per table)
  const activeSessions = db
    .prepare(
      `SELECT s.id as session_id, s.status as session_status,
              t.id as table_id, t.table_number, t.label as table_label, t.zone as table_zone,
              i.invoice_number, i.subtotal, i.discount_amount, i.tax_amount, i.service_charge,
              i.total_amount, i.paid_amount, i.status as invoice_status
       FROM table_sessions s
       JOIN dining_tables t ON t.id = s.table_id
       LEFT JOIN invoices i ON i.session_id = s.id
       WHERE s.restaurant_id = ? AND s.status != 'CLOSED'
       ORDER BY t.table_number ASC`
    )
    .all(DEMO_RESTAURANT_ID) as Record<string, unknown>[];

  const ordersBySession = new Map<string, Record<string, unknown>[]>();
  for (const o of enrichedOrders) {
    const sk = String(o.session_id);
    if (!ordersBySession.has(sk)) ordersBySession.set(sk, []);
    ordersBySession.get(sk)!.push(o);
  }

  const consolidatedTables = activeSessions.map((s) => ({
    ...s,
    orders: (ordersBySession.get(String(s.session_id)) || []).sort(
      (a, b) => Number(a.batch_number) - Number(b.batch_number)
    ),
  }));

  return NextResponse.json(
    JSON.parse(
      JSON.stringify({
        orders: enrichedOrders,
        consolidatedTables,
      })
    )
  );
}
