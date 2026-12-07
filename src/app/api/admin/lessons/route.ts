import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, bool, intOrNull, str } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Admin CRUD for lessons (nested under courses). */
export async function POST(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const courseId = str(b.courseId, 40);
    const title = str(b.title, 200);
    const durationMin = intOrNull(b.durationMin);
    if (!courseId || !title || durationMin === null) {
      return NextResponse.json(
        { error: "Course, title and duration (minutes) are required." },
        { status: 400 }
      );
    }
    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

    const maxSort = await db.lesson.aggregate({
      where: { courseId },
      _max: { sort: true },
    });

    const lesson = await db.lesson.create({
      data: {
        courseId,
        title,
        durationMin,
        isPreview: bool(b.isPreview),
        body: str(b.body, 20000) || "Lesson notes coming soon.",
        videoUrl: str(b.videoUrl, 500) || null,
        sort: intOrNull(b.sort) ?? (maxSort._max.sort ?? 0) + 1,
      },
    });
    return NextResponse.json({ ok: true, id: lesson.id }, { status: 201 });
  } catch (e) {
    console.error("[api/admin/lessons POST] failed:", e);
    return NextResponse.json({ error: "Could not create the lesson." }, { status: 500 });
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
    if (typeof b.title === "string" && b.title.trim()) data.title = str(b.title, 200);
    if ("durationMin" in b) {
      const d = intOrNull(b.durationMin);
      if (d !== null) data.durationMin = d;
    }
    if ("isPreview" in b) data.isPreview = bool(b.isPreview);
    if (typeof b.body === "string" && b.body.trim()) data.body = str(b.body, 20000);
    if ("videoUrl" in b) data.videoUrl = str(b.videoUrl, 500) || null;
    if ("sort" in b) data.sort = intOrNull(b.sort) ?? 99;

    await db.lesson.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/lessons PATCH] failed:", e);
    return NextResponse.json({ error: "Could not update the lesson." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = str(b.id, 40);
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
    await db.lesson.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/admin/lessons DELETE] failed:", e);
    return NextResponse.json({ error: "Could not delete the lesson." }, { status: 500 });
  }
}
