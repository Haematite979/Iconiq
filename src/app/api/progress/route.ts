import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Toggle lesson completion for the signed-in, enrolled student.
 * POST { lessonId, completed: boolean }
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const lessonId = typeof body.lessonId === "string" ? body.lessonId : "";
    const completed = body.completed === true;

    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: lesson.courseId } },
    });
    if (!enrollment) {
      return NextResponse.json(
        { error: "Enroll in the course to track progress." },
        { status: 403 }
      );
    }

    if (completed) {
      await db.lessonProgress.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId } },
        create: { userId: user.id, lessonId },
        update: {},
      });
    } else {
      await db.lessonProgress.deleteMany({
        where: { userId: user.id, lessonId },
      });
    }

    const done = await db.lessonProgress.count({
      where: { userId: user.id, lesson: { courseId: lesson.courseId } },
    });
    const total = await db.lesson.count({ where: { courseId: lesson.courseId } });

    return NextResponse.json({ ok: true, completed, done, total });
  } catch (e) {
    console.error("[api/progress] failed:", e);
    return NextResponse.json({ error: "Could not save progress." }, { status: 500 });
  }
}
