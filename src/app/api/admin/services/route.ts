import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, bool, intOrNull, str } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Admin CRUD for services. POST create / PATCH update / DELETE remove. */
export async function POST(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const name = str(b.name, 120);
    const slugInput = str(b.slug, 120);
    const slug =
      slugInput ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const description = str(b.description, 500);
    if (!name || !slug || !description) {
      return NextResponse.json({ error: "Name, slug and description are required." }, { status: 400 });
    }

    const exists = await db.service.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json({ error: "A service with that slug already exists." }, { status: 409 });
    }

    const priceNgn = intOrNull(b.priceNgn);
    const service = await db.service.create({
      data: {
        name,
        slug,
        description,
        priceNgn: priceNgn === null || bool(b.quoteOnRequest) ? null : priceNgn,
        quoteOnRequest: bool(b.quoteOnRequest),
        imageUrl: str(b.imageUrl, 300) || "/images/portfolio/fliers.jpg",
        hidden: bool(b.hidden),
        sort: intOrNull(b.sort) ?? 99,
      },
    });
    return NextResponse.json({ ok: true, id: service.id }, { status: 201 });
  } catch (e) {
    console.error("[api/admin/services POST] failed:", e);
    return NextResponse.json({ error: "Could not create the service." }, { status: 500 });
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
    if (typeof b.name === "string") data.name = str(b.name, 120);
    if (typeof b.slug === "string" && b.slug.trim()) data.slug = str(b.slug, 120);
    if (typeof b.description === "string") data.description = str(b.description, 500);
    if ("priceNgn" in b) {
      const price = intOrNull(b.priceNgn);
      data.priceNgn = price === null || bool(b.quoteOnRequest) ? null : price;
    }
    if ("quoteOnRequest" in b) data.quoteOnRequest = bool(b.quoteOnRequest);
    if (typeof b.imageUrl === "string" && b.imageUrl.trim()) data.imageUrl = str(b.imageUrl, 300);
    if ("hidden" in b) data.hidden = bool(b.hidden);
    if ("sort" in b) data.sort = intOrNull(b.sort) ?? 99;

    await db.service.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/services PATCH] failed:", e);
    return NextResponse.json({ error: "Could not update the service." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
    await db.service.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/services DELETE] failed:", e);
    return NextResponse.json({ error: "Could not delete the service." }, { status: 500 });
  }
}
