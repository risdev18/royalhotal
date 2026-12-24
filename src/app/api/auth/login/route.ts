import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  getSessionCookieName,
  signSessionToken,
  verifyPassword,
  StaffRole,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    const db = getDb();
    const user = db
      .prepare(
        `SELECT u.*, r.slug as restaurant_slug, r.name as restaurant_name
         FROM restaurant_users u
         JOIN restaurants r ON r.id = u.restaurant_id
         WHERE LOWER(u.email) = LOWER(?) AND u.is_active = 1
         LIMIT 1`
      )
      .get(parsed.data.email) as Record<string, unknown> | undefined;

    if (!user || !verifyPassword(parsed.data.password, String(user.password_hash))) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const sessionPayload = {
      userId: String(user.id),
      restaurantId: String(user.restaurant_id),
      email: String(user.email),
      name: String(user.name),
      role: String(user.role) as StaffRole,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    };

    const token = signSessionToken(sessionPayload);
    const res = NextResponse.json({
      user: {
        id: sessionPayload.userId,
        restaurantId: sessionPayload.restaurantId,
        email: sessionPayload.email,
        name: sessionPayload.name,
        role: sessionPayload.role,
        restaurantName: user.restaurant_name,
      },
    });

    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
