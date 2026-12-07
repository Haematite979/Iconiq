import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { parseLessonBody } from "@/lib/content";
import { LearnClient } from "@/components/learn-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lesson",
  robots: { index: false },
};

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;

  const course = await db.course.findUnique({
    where: { slug },
    include: { lessons: { orderBy: { sort: "asc" } } },
  });
  if (!course || !course.published) notFound();

  const lesson = course.lessons.find((l) => l.id === lessonId);
  if (!lesson) notFound();

  const user = await getSessionUser();
  if (!user) {
    // Middleware normally handles this; kept as a safety net.
    redirect(`/login?next=/courses/${slug}/learn/${lessonId}`);
  }

  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user!.id, courseId: course.id } },
  });

  // Gated: signed-in + enrolled, unless this lesson is a free preview.
  if (!enrollment && !lesson.isPreview) {
    redirect(`/courses/${slug}/checkout`);
  }

  const completed = await db.lessonProgress.findMany({
    where: { userId: user!.id, lesson: { courseId: course.id } },
    select: { lessonId: true },
  });
  const completedIds = completed.map((c) => c.lessonId);

  const parsed = parseLessonBody(lesson.body);

  return (
    <LearnClient
      courseSlug={course.slug}
      courseTitle={course.title}
      lessons={course.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        durationMin: l.durationMin,
        isPreview: l.isPreview,
      }))}
      current={{
        id: lesson.id,
        title: lesson.title,
        durationMin: lesson.durationMin,
        isPreview: lesson.isPreview,
      }}
      completedIds={completedIds}
      enrolled={Boolean(enrollment)}
      bodyParagraphs={parsed.paragraphs}
      keyPoints={parsed.keyPoints}
      videoUrl={lesson.videoUrl ?? null}
    />
  );
}
