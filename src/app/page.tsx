import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_SLUG, ensureSeeded } from "@/lib/seed";
import { getMenuForRestaurant, getRestaurantBySlug } from "@/lib/restaurant-service";
import { LuxuryHome } from "@/components/LuxuryHome";

export const dynamic = "force-dynamic";

export default function HomePage() {
  ensureSeeded();
  const restaurant = getRestaurantBySlug(DEMO_RESTAURANT_SLUG)!;
  const menu = getMenuForRestaurant(String(restaurant.id));
  const db = getDb();
  const tables = db
    .prepare(
      `SELECT id, table_number, label, zone, qr_token
       FROM dining_tables
       WHERE restaurant_id = ? AND is_active = 1
       ORDER BY table_number ASC`
    )
    .all(String(restaurant.id)) as {
    id: string;
    table_number: number;
    label: string;
    zone: string;
    qr_token: string;
  }[];

  return (
    <LuxuryHome
      restaurant={JSON.parse(JSON.stringify(restaurant)) as never}
      categories={JSON.parse(JSON.stringify(menu.categories)) as never}
      items={JSON.parse(JSON.stringify(menu.items)) as never}
      tables={JSON.parse(JSON.stringify(tables))}
    />
  );
}
