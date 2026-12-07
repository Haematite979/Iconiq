import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** /courses/<slug>/learn → first lesson (free preview if available). */
export default async function LearnIndexPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await db.course.findUnique({
    where: { slug },
    include: { lessons: { orderBy: { sort: "asc" } } },
  });
  if (!course || !course.published) notFound();

  const first = course.lessons[0];
  if (!first) notFound();

  // Signed-in + enrolled students start at lesson 01 regardless of previews.
  const user = await getSessionUser();
  const enrolled = user
    ? Boolean(
        await db.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
        })
      )
    : false;

  const target =
    enrolled || course.lessons.some((l) => l.isPreview && l.id === first.id)
      ? first
      : course.lessons.find((l) => l.isPreview) ?? first;

  redirect(`/courses/${slug}/learn/${target.id}`);
}
