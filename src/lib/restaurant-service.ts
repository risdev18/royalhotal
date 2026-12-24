import crypto from "node:crypto";
import { getDb } from "./db";
import { ensureSeeded, generateQrToken } from "./seed";
import { publishEvent } from "./events";

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export class ServiceError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "BAD_REQUEST") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface OrderItemInput {
  menuItemId: string;
  variantId?: string;
  addonIds?: string[];
  removedIngredients?: string[];
  specialInstructions?: string;
  quantity: number;
}

export interface SubmitOrderInput {
  restaurantId: string;
  tableId: string;
  sessionId: string;
  idempotencyKey: string;
  specialInstructions?: string;
  placedBy?: "customer" | "waiter" | "admin";
  items: OrderItemInput[];
}

export function getRestaurantBySlug(slug: string) {
  ensureSeeded();
  const db = getDb();
  return db
    .prepare("SELECT * FROM restaurants WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
}

export function getMenuForRestaurant(restaurantId: string) {
  ensureSeeded();
  const db = getDb();
  const categories = db
    .prepare(
      "SELECT * FROM menu_categories WHERE restaurant_id = ? AND is_active = 1 ORDER BY sort_order ASC"
    )
    .all(restaurantId) as Record<string, unknown>[];

  const items = db
    .prepare(
      "SELECT * FROM menu_items WHERE restaurant_id = ? AND is_deleted = 0 ORDER BY sort_order ASC"
    )
    .all(restaurantId) as Record<string, unknown>[];

  const variants = db
    .prepare(
      `SELECT v.* FROM menu_item_variants v
       JOIN menu_items m ON m.id = v.menu_item_id
       WHERE m.restaurant_id = ?`
    )
    .all(restaurantId) as Record<string, unknown>[];

  const addons = db
    .prepare(
      `SELECT a.* FROM menu_item_addons a
       JOIN menu_items m ON m.id = a.menu_item_id
       WHERE m.restaurant_id = ? AND a.is_available = 1`
    )
    .all(restaurantId) as Record<string, unknown>[];

  const variantsByItem = new Map<string, Record<string, unknown>[]>();
  for (const v of variants) {
    const k = String(v.menu_item_id);
    if (!variantsByItem.has(k)) variantsByItem.set(k, []);
    variantsByItem.get(k)!.push(v);
  }

  const addonsByItem = new Map<string, Record<string, unknown>[]>();
  for (const a of addons) {
    const k = String(a.menu_item_id);
    if (!addonsByItem.has(k)) addonsByItem.set(k, []);
    addonsByItem.get(k)!.push(a);
  }

  const enrichedItems = items.map((it) => ({
    ...it,
    allergens: JSON.parse(String(it.allergens_json || "[]")),
    is_bestseller: Boolean(it.is_bestseller),
    is_available: Boolean(it.is_available),
    variants: variantsByItem.get(String(it.id)) || [],
    addons: addonsByItem.get(String(it.id)) || [],
  }));

  return { categories, items: enrichedItems };
}

export function getSessionDetails(sessionId: string, restaurantId: string) {
  const db = getDb();
  const session = db
    .prepare("SELECT * FROM table_sessions WHERE id = ? AND restaurant_id = ?")
    .get(sessionId, restaurantId) as Record<string, unknown> | undefined;

  if (!session) return null;

  const orders = db
    .prepare(
      "SELECT * FROM orders WHERE session_id = ? AND restaurant_id = ? ORDER BY batch_number ASC, created_at ASC"
    )
    .all(sessionId, restaurantId) as Record<string, unknown>[];

  const orderItems = db
    .prepare(
      `SELECT oi.* FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.session_id = ? AND o.restaurant_id = ?`
    )
    .all(sessionId, restaurantId) as Record<string, unknown>[];

  const orderAddons = db
    .prepare(
      `SELECT oia.* FROM order_item_addons oia
       JOIN order_items oi ON oi.id = oia.order_item_id
       JOIN orders o ON o.id = oi.order_id
       WHERE o.session_id = ? AND o.restaurant_id = ?`
    )
    .all(sessionId, restaurantId) as Record<string, unknown>[];

  const addonsByOi = new Map<string, Record<string, unknown>[]>();
  for (const ad of orderAddons) {
    const k = String(ad.order_item_id);
    if (!addonsByOi.has(k)) addonsByOi.set(k, []);
    addonsByOi.get(k)!.push(ad);
  }

  const itemsByOrder = new Map<string, Record<string, unknown>[]>();
  for (const oi of orderItems) {
    const k = String(oi.order_id);
    if (!itemsByOrder.has(k)) itemsByOrder.set(k, []);
    itemsByOrder.get(k)!.push({
      ...oi,
      removed_ingredients: JSON.parse(String(oi.removed_ingredients_json || "[]")),
      addons: addonsByOi.get(String(oi.id)) || [],
    });
  }

  const enrichedOrders = orders.map((o) => ({
    ...o,
    items: itemsByOrder.get(String(o.id)) || [],
  }));

  const invoice = db
    .prepare("SELECT * FROM invoices WHERE session_id = ? AND restaurant_id = ?")
    .get(sessionId, restaurantId) as Record<string, unknown> | undefined;

  const payments = invoice
    ? (db
        .prepare("SELECT * FROM payments WHERE invoice_id = ? ORDER BY created_at ASC")
        .all(String(invoice.id)) as Record<string, unknown>[])
    : [];

  const waiterRequests = db
    .prepare(
      "SELECT * FROM waiter_requests WHERE session_id = ? AND restaurant_id = ? ORDER BY created_at DESC"
    )
    .all(sessionId, restaurantId) as Record<string, unknown>[];

  return {
    session,
    orders: enrichedOrders,
    invoice: invoice || null,
    payments,
    waiterRequests,
  };
}

export function resolveTableByToken(slug: string, qrToken: string) {
  ensureSeeded();
  const db = getDb();

  const restaurant = db
    .prepare("SELECT * FROM restaurants WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!restaurant) {
    throw new ServiceError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
  }

  const table = db
    .prepare(
      "SELECT * FROM dining_tables WHERE restaurant_id = ? AND qr_token = ? AND is_active = 1"
    )
    .get(String(restaurant.id), qrToken) as Record<string, unknown> | undefined;
  if (!table) {
    throw new ServiceError("Invalid or inactive table QR code", 404, "INVALID_QR_TOKEN");
  }

  let sessionId: string;
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare("SELECT id FROM table_sessions WHERE table_id = ? AND status != 'CLOSED'")
      .get(String(table.id)) as { id: string } | undefined;

    if (existing) {
      sessionId = existing.id;
    } else {
      sessionId = uid("sess");
      db.prepare(
        `INSERT INTO table_sessions (id, restaurant_id, table_id, status, guest_count)
         VALUES (?, ?, ?, 'ACTIVE', ?)`
      ).run(sessionId, String(restaurant.id), String(table.id), Number(table.capacity) || 2);

      const invCount = db
        .prepare("SELECT COUNT(*) as cnt FROM invoices WHERE restaurant_id = ?")
        .get(String(restaurant.id)) as { cnt: number };
      const invNum = `INV-2026-${String(invCount.cnt + 1).padStart(4, "0")}`;

      db.prepare(
        `INSERT INTO invoices (id, restaurant_id, session_id, table_id, invoice_number, status)
         VALUES (?, ?, ?, ?, ?, 'OPEN')`
      ).run(uid("inv"), String(restaurant.id), sessionId, String(table.id), invNum);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const details = getSessionDetails(sessionId, String(restaurant.id));
  const menu = getMenuForRestaurant(String(restaurant.id));

  return {
    restaurant,
    table,
    ...details,
    menu,
  };
}

export function recalculateInvoiceForSession(sessionId: string, restaurantId: string): void {
  const db = getDb();
  const restaurant = db
    .prepare("SELECT tax_rate, service_charge_rate FROM restaurants WHERE id = ?")
    .get(restaurantId) as { tax_rate: number; service_charge_rate: number };

  const sums = db
    .prepare(
      `SELECT COALESCE(SUM(subtotal), 0) as sub
       FROM orders
       WHERE session_id = ? AND restaurant_id = ? AND status NOT IN ('REJECTED', 'CANCELLED')`
    )
    .get(sessionId, restaurantId) as { sub: number };

  const invoice = db
    .prepare("SELECT * FROM invoices WHERE session_id = ? AND restaurant_id = ?")
    .get(sessionId, restaurantId) as Record<string, unknown> | undefined;

  if (!invoice) return;

  const subtotal = roundMoney(sums.sub);
  const discount = Math.min(Number(invoice.discount_amount || 0), subtotal);
  const taxable = Math.max(0, roundMoney(subtotal - discount));
  const taxAmount = roundMoney(taxable * restaurant.tax_rate);
  const serviceCharge = roundMoney(taxable * restaurant.service_charge_rate);
  const totalAmount = roundMoney(taxable + taxAmount + serviceCharge);
  const paidAmount = Number(invoice.paid_amount || 0);

  let status = "OPEN";
  if (totalAmount > 0 && paidAmount >= totalAmount) {
    status = "PAID";
  } else if (paidAmount > 0) {
    status = "PARTIALLY_PAID";
  }

  db.prepare(
    `UPDATE invoices
     SET subtotal = ?, discount_amount = ?, tax_amount = ?, service_charge = ?, total_amount = ?, status = ?
     WHERE id = ?`
  ).run(subtotal, discount, taxAmount, serviceCharge, totalAmount, status, String(invoice.id));
}

export function submitOrder(input: SubmitOrderInput) {
  ensureSeeded();
  if (!input.items || input.items.length === 0) {
    throw new ServiceError("Order must contain at least one item", 400, "EMPTY_ORDER");
  }

  const db = getDb();
  let createdOrderId = "";
  let wasIdempotentHit = false;

  db.exec("BEGIN IMMEDIATE");
  try {
    // 1. Idempotency check
    const existingOrder = db
      .prepare("SELECT * FROM orders WHERE idempotency_key = ?")
      .get(input.idempotencyKey) as Record<string, unknown> | undefined;
    if (existingOrder) {
      db.exec("COMMIT");
      wasIdempotentHit = true;
      createdOrderId = String(existingOrder.id);
    } else {
      // 2. Validate restaurant & session
      const restaurant = db
        .prepare("SELECT * FROM restaurants WHERE id = ?")
        .get(input.restaurantId) as Record<string, unknown> | undefined;
      if (!restaurant) {
        throw new ServiceError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
      }

      const session = db
        .prepare(
          "SELECT * FROM table_sessions WHERE id = ? AND restaurant_id = ? AND table_id = ?"
        )
        .get(input.sessionId, input.restaurantId, input.tableId) as
        | Record<string, unknown>
        | undefined;

      if (!session) {
        throw new ServiceError("Table session not found", 404, "SESSION_NOT_FOUND");
      }
      if (session.status === "CLOSED" || session.status === "PAID") {
        throw new ServiceError(
          "Cannot add orders to a paid or closed table session",
          409,
          "SESSION_CLOSED"
        );
      }

      // 3. Server-side price lookup & availability validation
      let orderSubtotal = 0;
      const preparedItems: {
        menuItemId: string;
        itemName: string;
        station: string;
        variantName: string | null;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
        removedIngredients: string[];
        specialInstructions: string | null;
        addons: { id: string; name: string; price: number }[];
      }[] = [];

      for (const line of input.items) {
        if (!Number.isInteger(line.quantity) || line.quantity <= 0 || line.quantity > 50) {
          throw new ServiceError("Invalid item quantity", 400, "INVALID_QUANTITY");
        }
        const menuItem = db
          .prepare(
            "SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ? AND is_deleted = 0"
          )
          .get(line.menuItemId, input.restaurantId) as Record<string, unknown> | undefined;

        if (!menuItem) {
          throw new ServiceError(`Menu item not found: ${line.menuItemId}`, 404, "ITEM_NOT_FOUND");
        }
        if (!menuItem.is_available) {
          throw new ServiceError(
            `${menuItem.name} is currently unavailable`,
            409,
            "ITEM_UNAVAILABLE"
          );
        }

        let unitPrice = Number(menuItem.price);
        let variantName: string | null = null;

        if (line.variantId) {
          const variant = db
            .prepare("SELECT * FROM menu_item_variants WHERE id = ? AND menu_item_id = ?")
            .get(line.variantId, line.menuItemId) as Record<string, unknown> | undefined;
          if (!variant) {
            throw new ServiceError("Invalid item variant selected", 400, "INVALID_VARIANT");
          }
          unitPrice += Number(variant.price_delta);
          variantName = String(variant.name);
        }

        const resolvedAddons: { id: string; name: string; price: number }[] = [];
        let addonsSum = 0;
        if (line.addonIds && line.addonIds.length > 0) {
          for (const adId of line.addonIds) {
            const addon = db
              .prepare(
                "SELECT * FROM menu_item_addons WHERE id = ? AND menu_item_id = ? AND is_available = 1"
              )
              .get(adId, line.menuItemId) as Record<string, unknown> | undefined;
            if (!addon) {
              throw new ServiceError("Invalid or unavailable add-on", 400, "INVALID_ADDON");
            }
            const adPrice = Number(addon.price);
            addonsSum += adPrice;
            resolvedAddons.push({
              id: String(addon.id),
              name: String(addon.name),
              price: adPrice,
            });
          }
        }

        const effectiveUnit = roundMoney(Math.max(0, unitPrice + addonsSum));
        const lineTotal = roundMoney(effectiveUnit * line.quantity);
        orderSubtotal = roundMoney(orderSubtotal + lineTotal);

        preparedItems.push({
          menuItemId: String(menuItem.id),
          itemName: String(menuItem.name),
          station: String(menuItem.station || "kitchen"),
          variantName,
          unitPrice: effectiveUnit,
          quantity: line.quantity,
          lineTotal,
          removedIngredients: line.removedIngredients || [],
          specialInstructions: line.specialInstructions || null,
          addons: resolvedAddons,
        });
      }

      const taxRate = Number(restaurant.tax_rate || 0.05);
      const svcRate = Number(restaurant.service_charge_rate || 0.05);
      const taxAmount = roundMoney(orderSubtotal * taxRate);
      const serviceCharge = roundMoney(orderSubtotal * svcRate);
      const totalAmount = roundMoney(orderSubtotal + taxAmount + serviceCharge);

      const batchRow = db
        .prepare("SELECT COUNT(*) as cnt FROM orders WHERE session_id = ?")
        .get(input.sessionId) as { cnt: number };
      const batchNumber = batchRow.cnt + 1;

      const totalOrdersRow = db
        .prepare("SELECT COUNT(*) as cnt FROM orders WHERE restaurant_id = ?")
        .get(input.restaurantId) as { cnt: number };
      const orderNumber = `ORD-${String(totalOrdersRow.cnt + 1).padStart(3, "0")}`;

      createdOrderId = uid("ord");
      db.prepare(
        `INSERT INTO orders (
          id, restaurant_id, session_id, table_id, order_number, batch_number,
          idempotency_key, status, subtotal, tax_amount, service_charge, total_amount,
          special_instructions, placed_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?, ?, ?, ?, ?)`
      ).run(
        createdOrderId,
        input.restaurantId,
        input.sessionId,
        input.tableId,
        orderNumber,
        batchNumber,
        input.idempotencyKey,
        orderSubtotal,
        taxAmount,
        serviceCharge,
        totalAmount,
        input.specialInstructions || null,
        input.placedBy || "customer"
      );

      const insertOi = db.prepare(
        `INSERT INTO order_items (
          id, order_id, menu_item_id, item_name, station, variant_name,
          unit_price, quantity, line_total, removed_ingredients_json, special_instructions, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW')`
      );
      const insertOiAddon = db.prepare(
        `INSERT INTO order_item_addons (id, order_item_id, addon_id, addon_name, price)
         VALUES (?, ?, ?, ?, ?)`
      );

      for (const pi of preparedItems) {
        const oiId = uid("oi");
        insertOi.run(
          oiId,
          createdOrderId,
          pi.menuItemId,
          pi.itemName,
          pi.station,
          pi.variantName,
          pi.unitPrice,
          pi.quantity,
          pi.lineTotal,
          JSON.stringify(pi.removedIngredients),
          pi.specialInstructions
        );
        for (const ad of pi.addons) {
          insertOiAddon.run(uid("oia"), oiId, ad.id, ad.name, ad.price);
        }
      }

      // Ensure invoice exists and recalculate consolidated bill
      const invExists = db
        .prepare("SELECT id FROM invoices WHERE session_id = ?")
        .get(input.sessionId);
      if (!invExists) {
        const invCnt = db
          .prepare("SELECT COUNT(*) as cnt FROM invoices WHERE restaurant_id = ?")
          .get(input.restaurantId) as { cnt: number };
        db.prepare(
          `INSERT INTO invoices (id, restaurant_id, session_id, table_id, invoice_number, status)
           VALUES (?, ?, ?, ?, ?, 'OPEN')`
        ).run(
          uid("inv"),
          input.restaurantId,
          input.sessionId,
          input.tableId,
          `INV-2026-${String(invCnt.cnt + 1).padStart(4, "0")}`
        );
      }

      recalculateInvoiceForSession(input.sessionId, input.restaurantId);

      db.prepare(
        `INSERT INTO audit_logs (id, restaurant_id, actor_role, action, entity_type, entity_id, details_json)
         VALUES (?, ?, ?, 'ORDER_SUBMITTED', 'order', ?, ?)`
      ).run(
        uid("aud"),
        input.restaurantId,
        input.placedBy || "customer",
        createdOrderId,
        JSON.stringify({ orderNumber, batchNumber, totalAmount })
      );

      db.exec("COMMIT");
    }
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // already rolled back
    }
    throw err;
  }

  const order = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(createdOrderId) as Record<string, unknown>;

  if (!wasIdempotentHit) {
    publishEvent("ORDER_CREATED", input.restaurantId, {
      orderId: createdOrderId,
      tableId: input.tableId,
      sessionId: input.sessionId,
      orderNumber: order.order_number,
    });
  }

  return { order, idempotent: wasIdempotentHit };
}

export function updateOrderStatus(
  restaurantId: string,
  orderId: string,
  status: "ACCEPTED" | "PREPARING" | "READY" | "SERVED" | "REJECTED" | "CANCELLED",
  actor: { id?: string; role: string },
  reason?: string
) {
  ensureSeeded();
  const db = getDb();

  db.exec("BEGIN IMMEDIATE");
  let sessionId = "";
  try {
    const order = db
      .prepare("SELECT * FROM orders WHERE id = ? AND restaurant_id = ?")
      .get(orderId, restaurantId) as Record<string, unknown> | undefined;
    if (!order) {
      throw new ServiceError("Order not found for this restaurant", 404, "ORDER_NOT_FOUND");
    }
    sessionId = String(order.session_id);

    if ((status === "REJECTED" || status === "CANCELLED") && !reason?.trim()) {
      throw new ServiceError(
        "A reason is required when rejecting or cancelling an order",
        400,
        "REASON_REQUIRED"
      );
    }

    db.prepare(
      `UPDATE orders
       SET status = ?, rejection_reason = COALESCE(?, rejection_reason), updated_at = datetime('now')
       WHERE id = ? AND restaurant_id = ?`
    ).run(status, reason || null, orderId, restaurantId);

    if (status === "PREPARING" || status === "READY" || status === "SERVED") {
      db.prepare("UPDATE order_items SET status = ? WHERE order_id = ?").run(status, orderId);
    }

    if (status === "REJECTED" || status === "CANCELLED") {
      recalculateInvoiceForSession(sessionId, restaurantId);
    }

    db.prepare(
      `INSERT INTO audit_logs (id, restaurant_id, actor_id, actor_role, action, entity_type, entity_id, details_json)
       VALUES (?, ?, ?, ?, ?, 'order', ?, ?)`
    ).run(
      uid("aud"),
      restaurantId,
      actor.id || null,
      actor.role,
      `ORDER_${status}`,
      orderId,
      JSON.stringify({ reason: reason || null })
    );

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }

  publishEvent("ORDER_UPDATED", restaurantId, { orderId, status, sessionId });
  return db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
}

export function createWaiterRequest(
  restaurantId: string,
  sessionId: string,
  tableId: string,
  requestType: "CALL_WAITER" | "WATER" | "CUTLERY" | "ASSISTANCE" | "BILL",
  message?: string
) {
  ensureSeeded();
  const db = getDb();
  const session = db
    .prepare("SELECT * FROM table_sessions WHERE id = ? AND restaurant_id = ? AND table_id = ?")
    .get(sessionId, restaurantId, tableId) as Record<string, unknown> | undefined;
  if (!session || session.status === "CLOSED") {
    throw new ServiceError("Active session not found", 404, "SESSION_NOT_FOUND");
  }

  const id = uid("req");
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `INSERT INTO waiter_requests (id, restaurant_id, session_id, table_id, request_type, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`
    ).run(id, restaurantId, sessionId, tableId, requestType, message || null);

    if (requestType === "BILL" && session.status === "ACTIVE") {
      db.prepare("UPDATE table_sessions SET status = 'BILL_REQUESTED' WHERE id = ?").run(sessionId);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  publishEvent("WAITER_REQUEST", restaurantId, { id, tableId, sessionId, requestType });
  if (requestType === "BILL") {
    publishEvent("SESSION_UPDATED", restaurantId, { sessionId, status: "BILL_REQUESTED" });
  }
  return db.prepare("SELECT * FROM waiter_requests WHERE id = ?").get(id);
}

export function applyDiscountAndRecordPayment(
  restaurantId: string,
  sessionId: string,
  opts: {
    discountAmount?: number;
    discountReason?: string;
    paymentAmount?: number;
    method?: "CASH" | "CARD" | "UPI" | "ONLINE";
    referenceCode?: string;
    actor: { id?: string; name: string; role: string };
  }
) {
  ensureSeeded();
  const db = getDb();

  db.exec("BEGIN IMMEDIATE");
  try {
    const invoice = db
      .prepare("SELECT * FROM invoices WHERE session_id = ? AND restaurant_id = ?")
      .get(sessionId, restaurantId) as Record<string, unknown> | undefined;
    if (!invoice) {
      throw new ServiceError("Invoice not found for session", 404, "INVOICE_NOT_FOUND");
    }

    if (typeof opts.discountAmount === "number" && opts.discountAmount >= 0) {
      db.prepare(
        "UPDATE invoices SET discount_amount = ?, discount_reason = ? WHERE id = ?"
      ).run(opts.discountAmount, opts.discountReason || "Staff discount", String(invoice.id));
      recalculateInvoiceForSession(sessionId, restaurantId);
    }

    const updatedInv = db
      .prepare("SELECT * FROM invoices WHERE id = ?")
      .get(String(invoice.id)) as Record<string, unknown>;

    if (typeof opts.paymentAmount === "number" && opts.paymentAmount > 0) {
      if (!opts.method) {
        throw new ServiceError("Payment method is required", 400, "METHOD_REQUIRED");
      }
      const payId = uid("pay");
      db.prepare(
        `INSERT INTO payments (id, restaurant_id, invoice_id, session_id, amount, method, reference_code, recorded_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED')`
      ).run(
        payId,
        restaurantId,
        String(invoice.id),
        sessionId,
        roundMoney(opts.paymentAmount),
        opts.method,
        opts.referenceCode || null,
        opts.actor.name
      );

      const newPaid = roundMoney(Number(updatedInv.paid_amount || 0) + opts.paymentAmount);
      const total = Number(updatedInv.total_amount || 0);
      const invStatus = newPaid >= total ? "PAID" : "PARTIALLY_PAID";

      db.prepare("UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?").run(
        newPaid,
        invStatus,
        String(invoice.id)
      );

      if (invStatus === "PAID") {
        db.prepare("UPDATE table_sessions SET status = 'PAID' WHERE id = ?").run(sessionId);
      } else {
        db.prepare("UPDATE table_sessions SET status = 'PAYMENT_PENDING' WHERE id = ?").run(
          sessionId
        );
      }

      db.prepare(
        `INSERT INTO audit_logs (id, restaurant_id, actor_id, actor_role, action, entity_type, entity_id, details_json)
         VALUES (?, ?, ?, ?, 'PAYMENT_RECORDED', 'invoice', ?, ?)`
      ).run(
        uid("aud"),
        restaurantId,
        opts.actor.id || null,
        opts.actor.role,
        String(invoice.id),
        JSON.stringify({ amount: opts.paymentAmount, method: opts.method, newPaid })
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }

  publishEvent("PAYMENT_RECORDED", restaurantId, { sessionId });
  publishEvent("SESSION_UPDATED", restaurantId, { sessionId });

  return getSessionDetails(sessionId, restaurantId);
}

export function closeTableSession(
  restaurantId: string,
  sessionId: string,
  actor: { id?: string; role: string }
) {
  ensureSeeded();
  const db = getDb();
  const session = db
    .prepare("SELECT * FROM table_sessions WHERE id = ? AND restaurant_id = ?")
    .get(sessionId, restaurantId) as Record<string, unknown> | undefined;

  if (!session) {
    throw new ServiceError("Session not found", 404, "SESSION_NOT_FOUND");
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      "UPDATE table_sessions SET status = 'CLOSED', closed_at = datetime('now') WHERE id = ?"
    ).run(sessionId);

    db.prepare(
      "UPDATE waiter_requests SET status = 'RESOLVED', resolved_at = datetime('now') WHERE session_id = ? AND status != 'RESOLVED'"
    ).run(sessionId);

    db.prepare(
      `INSERT INTO audit_logs (id, restaurant_id, actor_id, actor_role, action, entity_type, entity_id)
       VALUES (?, ?, ?, ?, 'SESSION_CLOSED', 'table_session', ?)`
    ).run(uid("aud"), restaurantId, actor.id || null, actor.role, sessionId);

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  publishEvent("SESSION_UPDATED", restaurantId, { sessionId, status: "CLOSED" });
  return { closed: true, sessionId };
}

export function regenerateTableToken(restaurantId: string, tableId: string) {
  ensureSeeded();
  const db = getDb();
  const token = generateQrToken();
  const res = db
    .prepare("UPDATE dining_tables SET qr_token = ? WHERE id = ? AND restaurant_id = ?")
    .run(token, tableId, restaurantId);
  if (res.changes === 0) {
    throw new ServiceError("Table not found", 404, "TABLE_NOT_FOUND");
  }
  return db.prepare("SELECT * FROM dining_tables WHERE id = ?").get(tableId);
}
