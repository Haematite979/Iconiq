import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function clean(v: unknown, max = 2000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;

    const name = clean(body.name, 120);
    const contact = clean(body.contact, 160);
    const brief = clean(body.brief, 4000);
    const budget = clean(body.budget, 120) || null;
    const preferredChannel = body.preferredChannel === "email" ? "email" : "whatsapp";

    const types = Array.isArray(body.types)
      ? body.types.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 60)).filter(Boolean)
      : [];

    let deadline: Date | null = null;
    if (typeof body.deadline === "string" && body.deadline.trim()) {
      const d = new Date(`${body.deadline.trim()}T00:00:00.000Z`);
      if (!Number.isNaN(d.getTime())) deadline = d;
    }

    if (!name || !contact || !brief) {
      return NextResponse.json(
        { error: "Name, contact and brief are required." },
        { status: 400 }
      );
    }
    if (types.length === 0) {
      return NextResponse.json({ error: "Pick at least one design type." }, { status: 400 });
    }

    const inquiry = await db.inquiry.create({
      data: {
        name,
        contact,
        brief,
        types: types.join(","),
        deadline,
        budget,
        preferredChannel,
      },
    });

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (e) {
    console.error("[api/inquiries] failed:", e);
    return NextResponse.json({ error: "Could not save your inquiry." }, { status: 500 });
  }
}
