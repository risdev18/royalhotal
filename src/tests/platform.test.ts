import { beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

// Use an isolated temporary SQLite database for automated tests
const testDbPath = path.join(os.tmpdir(), `royal_test_${Date.now()}.db`);
process.env.ROYAL_DB_PATH = testDbPath;

import { getDb, resetDbConnection } from "../lib/db";
import {
  DEMO_RESTAURANT_ID,
  DEMO_RESTAURANT_SLUG,
  SECOND_RESTAURANT_ID,
  resetDemoData,
} from "../lib/seed";
import {
  applyDiscountAndRecordPayment,
  closeTableSession,
  resolveTableByToken,
  ServiceError,
  submitOrder,
  updateOrderStatus,
} from "../lib/restaurant-service";
import { hasRole, StaffSession } from "../lib/auth";

describe("OMBRIX Royal Family Restaurant — Core QR, Session, Billing & Security Tests", () => {
  beforeEach(() => {
    resetDbConnection();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    resetDemoData();
  });

  it("1-4. Generates 25 unique cryptographic QR tokens that resolve to the correct tables and shared menu", () => {
    const db = getDb();
    const tables = db
      .prepare("SELECT * FROM dining_tables WHERE restaurant_id = ? ORDER BY table_number ASC")
      .all(DEMO_RESTAURANT_ID) as { id: string; table_number: number; qr_token: string }[];

    expect(tables).toHaveLength(25);

    const uniqueTokens = new Set(tables.map((t) => t.qr_token));
    expect(uniqueTokens.size).toBe(25);

    // Tokens must not expose sequential DB IDs
    for (const t of tables) {
      expect(t.qr_token).not.toBe(t.id);
      expect(t.qr_token.length).toBeGreaterThanOrEqual(20);
    }

    const res1 = resolveTableByToken(DEMO_RESTAURANT_SLUG, tables[0].qr_token);
    const res25 = resolveTableByToken(DEMO_RESTAURANT_SLUG, tables[24].qr_token);

    expect((res1.table as { table_number: number }).table_number).toBe(1);
    expect((res25.table as { table_number: number }).table_number).toBe(25);
    expect(res1.menu.items.length).toBeGreaterThanOrEqual(35);
    expect(res1.menu.items.length).toBe(res25.menu.items.length);
  });

  it("5-7. Submits multiple order batches into one active session without duplicating items, and leaves Table 25 unaffected", () => {
    const db = getDb();
    const t1 = db
      .prepare("SELECT qr_token FROM dining_tables WHERE restaurant_id = ? AND table_number = 1")
      .get(DEMO_RESTAURANT_ID) as { qr_token: string };
    const t25 = db
      .prepare("SELECT qr_token FROM dining_tables WHERE restaurant_id = ? AND table_number = 25")
      .get(DEMO_RESTAURANT_ID) as { qr_token: string };

    const resolved1 = resolveTableByToken(DEMO_RESTAURANT_SLUG, t1.qr_token);
    const initialOrderCount = resolved1.orders!.length;

    // Submit Batch #2 on Table 01
    const batch2 = submitOrder({
      restaurantId: DEMO_RESTAURANT_ID,
      tableId: String((resolved1.table as { id: string }).id),
      sessionId: String((resolved1.session as { id: string }).id),
      idempotencyKey: "key-batch-2",
      items: [{ menuItemId: "item_sizzling_brownie", quantity: 2 }],
    });
    expect(batch2.idempotent).toBe(false);

    // Duplicate submission with same idempotencyKey must NOT create a new order
    const dup = submitOrder({
      restaurantId: DEMO_RESTAURANT_ID,
      tableId: String((resolved1.table as { id: string }).id),
      sessionId: String((resolved1.session as { id: string }).id),
      idempotencyKey: "key-batch-2",
      items: [{ menuItemId: "item_sizzling_brownie", quantity: 2 }],
    });
    expect(dup.idempotent).toBe(true);

    // Re-scanning Table 01 resumes the same active session with both orders
    const resumed1 = resolveTableByToken(DEMO_RESTAURANT_SLUG, t1.qr_token);
    expect((resumed1.session as { id: string }).id).toBe(
      (resolved1.session as { id: string }).id
    );
    expect(resumed1.orders!.length).toBe(initialOrderCount + 1);

    // Table 25 remains completely isolated and has 0 orders
    const resolved25 = resolveTableByToken(DEMO_RESTAURANT_SLUG, t25.qr_token);
    expect(resolved25.orders!.length).toBe(0);
  });

  it("8-10. Calculates consolidated billing, discounts, taxes, payments, blocks closed sessions, and starts a fresh session after closure", () => {
    const db = getDb();
    const t10 = db
      .prepare("SELECT qr_token FROM dining_tables WHERE restaurant_id = ? AND table_number = 10")
      .get(DEMO_RESTAURANT_ID) as { qr_token: string };

    const s1 = resolveTableByToken(DEMO_RESTAURANT_SLUG, t10.qr_token);
    const tableId = String((s1.table as { id: string }).id);
    const sessionId = String((s1.session as { id: string }).id);

    // Order 1: 2x Butter Chicken (420 * 2 = 840)
    submitOrder({
      restaurantId: DEMO_RESTAURANT_ID,
      tableId,
      sessionId,
      idempotencyKey: "t10-o1",
      items: [{ menuItemId: "item_butter_chicken", quantity: 2 }],
    });

    // Order 2: 2x Garlic Naan (95 * 2 = 190) -> Consolidated subtotal = 1030
    submitOrder({
      restaurantId: DEMO_RESTAURANT_ID,
      tableId,
      sessionId,
      idempotencyKey: "t10-o2",
      items: [{ menuItemId: "item_garlic_naan", quantity: 2 }],
    });

    // Apply ₹30 discount -> taxable = 1000, GST (5%) = 50, Service (5%) = 50, Total = 1100
    const billed = applyDiscountAndRecordPayment(DEMO_RESTAURANT_ID, sessionId, {
      discountAmount: 30,
      discountReason: "Loyalty",
      paymentAmount: 1100,
      method: "UPI",
      actor: { name: "Owner", role: "owner" },
    });

    const inv = billed!.invoice as {
      subtotal: number;
      discount_amount: number;
      tax_amount: number;
      service_charge: number;
      total_amount: number;
      paid_amount: number;
      status: string;
    };
    expect(inv.subtotal).toBe(1030);
    expect(inv.discount_amount).toBe(30);
    expect(inv.tax_amount).toBe(50);
    expect(inv.service_charge).toBe(50);
    expect(inv.total_amount).toBe(1100);
    expect(inv.paid_amount).toBe(1100);
    expect(inv.status).toBe("PAID");

    // Close session
    closeTableSession(DEMO_RESTAURANT_ID, sessionId, { role: "owner" });

    // Closed session cannot receive accidental additions
    expect(() =>
      submitOrder({
        restaurantId: DEMO_RESTAURANT_ID,
        tableId,
        sessionId,
        idempotencyKey: "t10-after-close",
        items: [{ menuItemId: "item_garlic_naan", quantity: 1 }],
      })
    ).toThrowError(ServiceError);

    // Next scan starts a fresh session
    const s2 = resolveTableByToken(DEMO_RESTAURANT_SLUG, t10.qr_token);
    expect((s2.session as { id: string }).id).not.toBe(sessionId);
    expect(s2.orders!.length).toBe(0);
  });

  it("11-15. Enforces unavailable item block, server-side pricing, role auth, and multi-tenant isolation", () => {
    const db = getDb();
    const t12 = db
      .prepare("SELECT qr_token FROM dining_tables WHERE restaurant_id = ? AND table_number = 12")
      .get(DEMO_RESTAURANT_ID) as { qr_token: string };
    const s = resolveTableByToken(DEMO_RESTAURANT_SLUG, t12.qr_token);
    const tableId = String((s.table as { id: string }).id);
    const sessionId = String((s.session as { id: string }).id);

    // Mark item unavailable
    db.prepare("UPDATE menu_items SET is_available = 0 WHERE id = 'item_gulab_jamun'").run();
    expect(() =>
      submitOrder({
        restaurantId: DEMO_RESTAURANT_ID,
        tableId,
        sessionId,
        idempotencyKey: "unavail-1",
        items: [{ menuItemId: "item_gulab_jamun", quantity: 1 }],
      })
    ).toThrowError(/unavailable/i);

    // Server calculates price regardless of any client tampering (input type doesn't even accept price)
    const ord = submitOrder({
      restaurantId: DEMO_RESTAURANT_ID,
      tableId,
      sessionId,
      idempotencyKey: "price-check-1",
      items: [{ menuItemId: "item_butter_chicken", quantity: 1 }],
    });
    expect((ord.order as { subtotal: number }).subtotal).toBe(420);

    // Cross-tenant isolation: Second restaurant cannot update First restaurant's order
    expect(() =>
      updateOrderStatus(
        SECOND_RESTAURANT_ID,
        String((ord.order as { id: string }).id),
        "ACCEPTED",
        { role: "owner" }
      )
    ).toThrowError(/not found/i);

    // Role authorization check
    const waiterSession: StaffSession = {
      userId: "u1",
      restaurantId: DEMO_RESTAURANT_ID,
      email: "w@r.in",
      name: "Waiter",
      role: "waiter",
      exp: Date.now() + 10000,
    };
    expect(hasRole(waiterSession, ["owner"])).toBe(false);
    expect(hasRole(waiterSession, ["waiter", "owner"])).toBe(true);
    expect(hasRole(null, ["owner"])).toBe(false);
  });

  it("16. Demo reset restores 25 tables and clean sample data", () => {
    const summary = resetDemoData();
    expect(summary.tablesCount).toBe(25);
    expect(summary.categoriesCount).toBe(9);
    expect(summary.itemsCount).toBeGreaterThanOrEqual(35);
  });
});
