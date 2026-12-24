import { getDb } from "@/lib/db";
import { DEMO_RESTAURANT_SLUG, ensureSeeded } from "@/lib/seed";
import { getRestaurantBySlug } from "@/lib/restaurant-service";
import { DemoBar } from "@/components/DemoBar";
import { LiveQrDemoShowcase } from "@/components/LiveQrDemoShowcase";

export const dynamic = "force-dynamic";

export default function ShopOwnerDemoPage() {
  ensureSeeded();
  const restaurant = getRestaurantBySlug(DEMO_RESTAURANT_SLUG)!;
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

  const plainTables = JSON.parse(JSON.stringify(tables));
  const plainRestaurant = JSON.parse(JSON.stringify(restaurant));

  return (
    <div className="min-h-screen bg-[#120E0B] text-[#F5F0E8]">
      <DemoBar tables={plainTables} currentRoute="demo" />
      <LiveQrDemoShowcase
        restaurantId={String(plainRestaurant.id)}
        slug={String(plainRestaurant.slug)}
        currencySymbol={String(plainRestaurant.currency_symbol || "₹")}
        tables={plainTables}
      />
    </div>
  );
}
