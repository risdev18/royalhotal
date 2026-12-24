import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_SLUG, ensureSeeded } from "@/lib/seed";
import { getMenuForRestaurant, getRestaurantBySlug } from "@/lib/restaurant-service";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const slug = req.nextUrl.searchParams.get("slug") || DEMO_RESTAURANT_SLUG;
  const restaurant = getRestaurantBySlug(slug);
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const menu = getMenuForRestaurant(String(restaurant.id));
  const db = getDb();
  const tables = db
    .prepare(
      `SELECT id, table_number, label, capacity, zone, qr_token, is_active
       FROM dining_tables
       WHERE restaurant_id = ? AND is_active = 1
       ORDER BY table_number ASC`
    )
    .all(String(restaurant.id));

  return NextResponse.json({
    restaurant,
    categories: menu.categories,
    items: menu.items,
    tables,
  });
}
