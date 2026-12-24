import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const globalForDb = globalThis as unknown as {
  __royalDb?: DatabaseSync;
};

export function getDbPath(): string {
  if (process.env.ROYAL_DB_PATH) {
    return process.env.ROYAL_DB_PATH;
  }
  if (process.env.VERCEL) {
    return "/tmp/royal_restaurant.db";
  }
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "royal_restaurant.db");
}

export function createSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT,
      tagline TEXT,
      description TEXT,
      currency_code TEXT NOT NULL DEFAULT 'INR',
      currency_symbol TEXT NOT NULL DEFAULT '₹',
      tax_rate REAL NOT NULL DEFAULT 0.05,
      tax_name TEXT NOT NULL DEFAULT 'GST',
      service_charge_rate REAL NOT NULL DEFAULT 0.05,
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
      locale TEXT NOT NULL DEFAULT 'en-IN',
      phone TEXT,
      whatsapp TEXT,
      email TEXT,
      address TEXT,
      opening_hours TEXT,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS restaurant_users (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('platform_admin','owner','manager','kitchen','waiter')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(restaurant_id, email)
    );

    CREATE TABLE IF NOT EXISTS dining_tables (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      table_number INTEGER NOT NULL,
      label TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      zone TEXT NOT NULL DEFAULT 'Main Hall',
      qr_token TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(restaurant_id, table_number)
    );

    CREATE TABLE IF NOT EXISTS table_sessions (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      table_id TEXT NOT NULL REFERENCES dining_tables(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('ACTIVE','BILL_REQUESTED','PAYMENT_PENDING','PAID','CLOSED')) DEFAULT 'ACTIVE',
      guest_count INTEGER NOT NULL DEFAULT 2,
      opened_at TEXT NOT NULL DEFAULT (datetime('now')),
      closed_at TEXT
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_session_per_table
      ON table_sessions(table_id)
      WHERE status != 'CLOSED';

    CREATE TABLE IF NOT EXISTS menu_categories (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      name_hi TEXT,
      name_mr TEXT,
      slug TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(restaurant_id, slug)
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      name_hi TEXT,
      name_mr TEXT,
      description TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      image_url TEXT NOT NULL,
      dietary_type TEXT NOT NULL CHECK (dietary_type IN ('veg','non_veg','vegan')) DEFAULT 'veg',
      allergens_json TEXT NOT NULL DEFAULT '[]',
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      station TEXT NOT NULL CHECK (station IN ('kitchen','bar','dessert')) DEFAULT 'kitchen',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menu_item_variants (
      id TEXT PRIMARY KEY,
      menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price_delta REAL NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menu_item_addons (
      id TEXT PRIMARY KEY,
      menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
      table_id TEXT NOT NULL REFERENCES dining_tables(id) ON DELETE CASCADE,
      order_number TEXT NOT NULL,
      batch_number INTEGER NOT NULL DEFAULT 1,
      idempotency_key TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('NEW','ACCEPTED','PREPARING','READY','SERVED','REJECTED','CANCELLED')) DEFAULT 'NEW',
      subtotal REAL NOT NULL,
      tax_amount REAL NOT NULL,
      service_charge REAL NOT NULL,
      total_amount REAL NOT NULL,
      special_instructions TEXT,
      rejection_reason TEXT,
      placed_by TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id TEXT NOT NULL REFERENCES menu_items(id),
      item_name TEXT NOT NULL,
      station TEXT NOT NULL DEFAULT 'kitchen',
      variant_name TEXT,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total REAL NOT NULL,
      removed_ingredients_json TEXT NOT NULL DEFAULT '[]',
      special_instructions TEXT,
      status TEXT NOT NULL CHECK (status IN ('NEW','PREPARING','READY','SERVED')) DEFAULT 'NEW'
    );

    CREATE TABLE IF NOT EXISTS order_item_addons (
      id TEXT PRIMARY KEY,
      order_item_id TEXT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
      addon_id TEXT NOT NULL,
      addon_name TEXT NOT NULL,
      price REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS waiter_requests (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
      table_id TEXT NOT NULL REFERENCES dining_tables(id) ON DELETE CASCADE,
      request_type TEXT NOT NULL CHECK (request_type IN ('CALL_WAITER','WATER','CUTLERY','ASSISTANCE','BILL')),
      message TEXT,
      status TEXT NOT NULL CHECK (status IN ('PENDING','ACKNOWLEDGED','RESOLVED')) DEFAULT 'PENDING',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      guest_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      reservation_date TEXT NOT NULL,
      reservation_time TEXT NOT NULL,
      guests_count INTEGER NOT NULL CHECK (guests_count > 0),
      special_requests TEXT,
      status TEXT NOT NULL CHECK (status IN ('ENQUIRY','CONFIRMED','CANCELLED','COMPLETED')) DEFAULT 'ENQUIRY',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      session_id TEXT UNIQUE NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
      table_id TEXT NOT NULL REFERENCES dining_tables(id) ON DELETE CASCADE,
      invoice_number TEXT NOT NULL,
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      discount_reason TEXT,
      tax_amount REAL NOT NULL DEFAULT 0,
      service_charge REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('OPEN','PARTIALLY_PAID','PAID','REFUNDED')) DEFAULT 'OPEN',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
      amount REAL NOT NULL CHECK (amount > 0),
      method TEXT NOT NULL CHECK (method IN ('CASH','CARD','UPI','ONLINE')),
      reference_code TEXT,
      recorded_by TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('VERIFIED','REFUNDED')) DEFAULT 'VERIFIED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      actor_id TEXT,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loyalty_accounts (
      phone TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      guest_name TEXT,
      points_balance INTEGER NOT NULL DEFAULT 0,
      total_visits INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_restaurant_created ON orders(restaurant_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_session ON orders(session_id);
    CREATE INDEX IF NOT EXISTS idx_tables_token ON dining_tables(qr_token);
    CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
    CREATE INDEX IF NOT EXISTS idx_waiter_requests_status ON waiter_requests(restaurant_id, status);
  `);
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__royalDb) {
    const db = new DatabaseSync(getDbPath());
    createSchema(db);
    globalForDb.__royalDb = db;
  }
  return globalForDb.__royalDb;
}

export function resetDbConnection(): void {
  if (globalForDb.__royalDb) {
    globalForDb.__royalDb.close();
    globalForDb.__royalDb = undefined;
  }
}
