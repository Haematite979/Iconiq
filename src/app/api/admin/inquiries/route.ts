import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, str } from "@/lib/admin";

export const dynamic = "force-dynamic";

const VALID = new Set(["new", "in-progress", "done"]);

/** Admin: update an inquiry's status. */
export async function PATCH(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    const status = str(b.status, 20);
    if (!id || !VALID.has(status)) {
      return NextResponse.json({ error: "Missing id or invalid status." }, { status: 400 });
    }
    await db.inquiry.update({ where: { id }, data: { status } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/inquiries PATCH] failed:", e);
    return NextResponse.json({ error: "Could not update the inquiry." }, { status: 500 });
  }
}
