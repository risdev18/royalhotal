import { NextResponse } from "next/server";
import { getStaffSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getMenuForRestaurant } from "@/lib/restaurant-service";

export async function GET() {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "manager", "kitchen", "waiter"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  ensureSeeded();
  const db = getDb();
  const rid = session!.restaurantId;

  const restaurant = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(rid);

  const tables = db
    .prepare(
      `SELECT t.*,
              s.id as active_session_id,
              s.status as session_status,
              s.opened_at as session_opened_at,
              i.id as invoice_id,
              i.invoice_number,
              i.subtotal as invoice_subtotal,
              i.discount_amount as invoice_discount,
              i.tax_amount as invoice_tax,
              i.service_charge as invoice_service_charge,
              i.total_amount as invoice_total,
              i.paid_amount as invoice_paid,
              i.status as invoice_status,
              (SELECT COUNT(*) FROM orders o WHERE o.session_id = s.id AND o.status NOT IN ('REJECTED','CANCELLED')) as order_count,
              (SELECT o2.status FROM orders o2 WHERE o2.session_id = s.id ORDER BY o2.created_at DESC LIMIT 1) as latest_order_status
       FROM dining_tables t
       LEFT JOIN table_sessions s ON s.table_id = t.id AND s.status != 'CLOSED'
       LEFT JOIN invoices i ON i.session_id = s.id
       WHERE t.restaurant_id = ?
       ORDER BY t.table_number ASC`
    )
    .all(rid);

  const orders = db
    .prepare(
      `SELECT o.*, t.table_number, t.label as table_label, t.zone as table_zone
       FROM orders o
       JOIN dining_tables t ON t.id = o.table_id
       WHERE o.restaurant_id = ?
       ORDER BY o.created_at DESC
       LIMIT 100`
    )
    .all(rid) as Record<string, unknown>[];

  const orderIds = orders.map((o) => String(o.id));
  const itemsByOrder = new Map<string, Record<string, unknown>[]>();

  if (orderIds.length > 0) {
    const orderItems = db
      .prepare(
        `SELECT oi.* FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.restaurant_id = ?`
      )
      .all(rid) as Record<string, unknown>[];

    const orderAddons = db
      .prepare(
        `SELECT oia.* FROM order_item_addons oia
         JOIN order_items oi ON oi.id = oia.order_item_id
         JOIN orders o ON o.id = oi.order_id
         WHERE o.restaurant_id = ?`
      )
      .all(rid) as Record<string, unknown>[];

    const addonsByOi = new Map<string, Record<string, unknown>[]>();
    for (const ad of orderAddons) {
      const k = String(ad.order_item_id);
      if (!addonsByOi.has(k)) addonsByOi.set(k, []);
      addonsByOi.get(k)!.push(ad);
    }

    for (const oi of orderItems) {
      const k = String(oi.order_id);
      if (!itemsByOrder.has(k)) itemsByOrder.set(k, []);
      itemsByOrder.get(k)!.push({
        ...oi,
        removed_ingredients: JSON.parse(String(oi.removed_ingredients_json || "[]")),
        addons: addonsByOi.get(String(oi.id)) || [],
      });
    }
  }

  const enrichedOrders: Record<string, unknown>[] = orders.map((o) => ({
    ...o,
    items: itemsByOrder.get(String(o.id)) || [],
  }));

  const waiterRequests = db
    .prepare(
      `SELECT w.*, t.table_number, t.label as table_label
       FROM waiter_requests w
       JOIN dining_tables t ON t.id = w.table_id
       WHERE w.restaurant_id = ?
       ORDER BY CASE WHEN w.status = 'PENDING' THEN 0 ELSE 1 END, w.created_at DESC
       LIMIT 50`
    )
    .all(rid);

  const reservations = db
    .prepare(
      `SELECT * FROM reservations
       WHERE restaurant_id = ?
       ORDER BY reservation_date ASC, reservation_time ASC`
    )
    .all(rid);

  const payments = db
    .prepare(
      `SELECT p.*, i.invoice_number, t.label as table_label
       FROM payments p
       JOIN invoices i ON i.id = p.invoice_id
       JOIN table_sessions s ON s.id = p.session_id
       JOIN dining_tables t ON t.id = s.table_id
       WHERE p.restaurant_id = ?
       ORDER BY p.created_at DESC
       LIMIT 50`
    )
    .all(rid);

  const menu = getMenuForRestaurant(rid);

  // KPI summary
  const todayRevRow = db
    .prepare(
      `SELECT COALESCE(SUM(total_amount), 0) as rev, COUNT(*) as cnt
       FROM orders
       WHERE restaurant_id = ? AND status NOT IN ('REJECTED', 'CANCELLED')`
    )
    .get(rid) as { rev: number; cnt: number };

  const pendingPaymentsRow = db
    .prepare(
      `SELECT COALESCE(SUM(total_amount - paid_amount), 0) as due
       FROM invoices
       WHERE restaurant_id = ? AND status IN ('OPEN', 'PARTIALLY_PAID')`
    )
    .get(rid) as { due: number };

  return NextResponse.json({
    restaurant,
    user: session,
    kpis: {
      revenue: todayRevRow.rev,
      ordersCount: todayRevRow.cnt,
      activeTables: (tables as { active_session_id: string | null }[]).filter(
        (t) => t.active_session_id !== null
      ).length,
      pendingOrders: enrichedOrders.filter((o) => o.status === "NEW").length,
      preparingOrders: enrichedOrders.filter(
        (o) => o.status === "ACCEPTED" || o.status === "PREPARING"
      ).length,
      readyOrders: enrichedOrders.filter((o) => o.status === "READY").length,
      completedOrders: enrichedOrders.filter((o) => o.status === "SERVED").length,
      pendingPayments: pendingPaymentsRow.due,
      reservationsCount: reservations.length,
    },
    tables,
    orders: enrichedOrders,
    waiterRequests,
    reservations,
    payments,
    menu,
  });
}
