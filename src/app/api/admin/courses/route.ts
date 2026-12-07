import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, bool, intOrNull, str } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Admin CRUD for courses (not lessons — see /api/admin/lessons). */
export async function POST(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const title = str(b.title, 160);
    const slugInput = str(b.slug, 120);
    const slug =
      slugInput ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const outcome = str(b.outcome, 1000);
    const priceNgn = intOrNull(b.priceNgn);
    if (!title || !slug || !outcome || priceNgn === null) {
      return NextResponse.json(
        { error: "Title, slug, outcome and price are required." },
        { status: 400 }
      );
    }

    const exists = await db.course.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json({ error: "A course with that slug already exists." }, { status: 409 });
    }

    const course = await db.course.create({
      data: {
        title,
        slug,
        outcome,
        priceNgn,
        coverImage: str(b.coverImage, 300) || "/images/covers/design-fundamentals.jpg",
        published: b.published === undefined ? true : bool(b.published),
        sort: intOrNull(b.sort) ?? 99,
      },
    });
    return NextResponse.json({ ok: true, id: course.id }, { status: 201 });
  } catch (e) {
    console.error("[api/admin/courses POST] failed:", e);
    return NextResponse.json({ error: "Could not create the course." }, { status: 500 });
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
    if (typeof b.slug === "string" && b.slug.trim()) data.slug = str(b.slug, 120);
    if (typeof b.outcome === "string" && b.outcome.trim()) data.outcome = str(b.outcome, 1000);
    if ("priceNgn" in b) {
      const price = intOrNull(b.priceNgn);
      if (price !== null) data.priceNgn = price;
    }
    if (typeof b.coverImage === "string" && b.coverImage.trim()) data.coverImage = str(b.coverImage, 300);
    if ("published" in b) data.published = bool(b.published);
    if ("sort" in b) data.sort = intOrNull(b.sort) ?? 99;

    await db.course.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/courses PATCH] failed:", e);
    return NextResponse.json({ error: "Could not update the course." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
    await db.course.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/courses DELETE] failed:", e);
    return NextResponse.json({ error: "Could not delete the course." }, { status: 500 });
  }
}
