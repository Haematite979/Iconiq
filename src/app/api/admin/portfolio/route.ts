import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, bool, intOrNull, str } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Admin CRUD for portfolio items. */
export async function POST(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const title = str(b.title, 160);
    const type = str(b.type, 80);
    const imageUrl = str(b.imageUrl, 300);
    if (!title || !type || !imageUrl) {
      return NextResponse.json({ error: "Title, type and image path are required." }, { status: 400 });
    }
    const item = await db.portfolioItem.create({
      data: {
        title,
        type,
        imageUrl,
        hidden: bool(b.hidden),
        sort: intOrNull(b.sort) ?? 99,
      },
    });
    return NextResponse.json({ ok: true, id: item.id }, { status: 201 });
  } catch (e) {
    console.error("[api/admin/portfolio POST] failed:", e);
    return NextResponse.json({ error: "Could not create the portfolio item." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

    const data: Record<string, unknown> = {};
    if (typeof b.title === "string" && b.title.trim()) data.title = str(b.title, 160);
    if (typeof b.type === "string" && b.type.trim()) data.type = str(b.type, 80);
    if (typeof b.imageUrl === "string" && b.imageUrl.trim()) data.imageUrl = str(b.imageUrl, 300);
    if ("hidden" in b) data.hidden = bool(b.hidden);
    if ("sort" in b) data.sort = intOrNull(b.sort) ?? 99;

    await db.portfolioItem.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/portfolio PATCH] failed:", e);
    return NextResponse.json({ error: "Could not update the portfolio item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
    await db.portfolioItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/portfolio DELETE] failed:", e);
    return NextResponse.json({ error: "Could not delete the portfolio item." }, { status: 500 });
  }
}
