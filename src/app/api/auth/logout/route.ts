import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/auth/logout] failed:", e);
    return NextResponse.json({ error: "Could not sign you out." }, { status: 500 });
  }
}
