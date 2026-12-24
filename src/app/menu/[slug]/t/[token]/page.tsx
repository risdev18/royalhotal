import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { resolveTableByToken, ServiceError } from "@/lib/restaurant-service";
import { QrTableExperience } from "@/components/QrTableExperience";

export const dynamic = "force-dynamic";

export default async function TableQrPage(context: {
  params: Promise<{ slug: string; token: string }>;
}) {
  ensureSeeded();
  const { slug, token } = await context.params;

  let data;
  try {
    data = resolveTableByToken(slug, token);
  } catch (err) {
    if (err instanceof ServiceError) {
      notFound();
    }
    throw err;
  }

  const db = getDb();
  const tables = db
    .prepare(
      `SELECT id, table_number, label, zone, qr_token
       FROM dining_tables
       WHERE restaurant_id = ? AND is_active = 1
       ORDER BY table_number ASC`
    )
    .all(String((data.restaurant as { id: string }).id)) as {
    id: string;
    table_number: number;
    label: string;
    zone: string;
    qr_token: string;
  }[];

  return (
    <QrTableExperience
      initialData={JSON.parse(JSON.stringify(data)) as never}
      tables={JSON.parse(JSON.stringify(tables))}
      slug={slug}
      token={token}
    />
  );
}
