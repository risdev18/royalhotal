import { NextResponse } from "next/server";
import { getStaffSession, hasRole } from "@/lib/auth";
import { resetDemoData, DEMO_RESTAURANT_ID } from "@/lib/seed";
import { publishEvent } from "@/lib/events";

export async function POST() {
  const session = await getStaffSession();
  if (!hasRole(session, ["owner", "platform_admin"])) {
    return NextResponse.json(
      { error: "Only restaurant owners can reset demo data" },
      { status: 403 }
    );
  }

  const summary = resetDemoData();
  publishEvent("DEMO_RESET", DEMO_RESTAURANT_ID, summary);
  return NextResponse.json({ ok: true, ...summary });
}
