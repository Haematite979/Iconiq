import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 160) : "";
    const password = typeof body.password === "string" ? body.password : "";

    const user = await db.user.findUnique({ where: { email } });
    // Generic error message: never reveal whether the email exists.
    if (!user || !verifyPassword(password, user.passHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(user.id);
    const next =
      typeof body.next === "string" && body.next.startsWith("/") && !body.next.startsWith("//")
        ? body.next
        : "/account";
    return NextResponse.json({ ok: true, redirect: next });
  } catch (e) {
    console.error("[api/auth/login] failed:", e);
    return NextResponse.json({ error: "Could not sign you in." }, { status: 500 });
  }
}
