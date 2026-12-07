import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ngn } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await db.course.findUnique({ where: { slug } });
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.outcome,
  };
}

export default async function CourseDetailPage({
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

  const user = await getSessionUser();
  const enrollment = user
    ? await db.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      })
    : null;

  const previewLesson = course.lessons.find((l) => l.isPreview) ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Header */}
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="caption">Course</p>
          <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            {course.title}
          </h1>
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border-2 border-black">
            <Image
              src={course.coverImage}
              alt={`${course.title} course cover`}
              fill
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="object-cover"
              priority
            />
          </div>
          <div className="mt-10">
            <h2 className="h2" style={{ fontFamily: "var(--font-display)" }}>
              What you&apos;ll walk away with
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed">{course.outcome}</p>
          </div>

          <div className="mt-10">
            <h2 className="h2" style={{ fontFamily: "var(--font-display)" }}>
              What you&apos;ll learn
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.lessons.map((l) => (
                <li key={l.id} className="flex items-start gap-3 text-[15px] font-medium">
                  <span className="mt-1 size-4 shrink-0 rounded-full border-2 border-black" aria-hidden="true" />
                  {l.title}
                </li>
              ))}
            </ul>
          </div>

          {/* Curriculum */}
          <div className="mt-12">
            <h2 className="h2" style={{ fontFamily: "var(--font-display)" }}>
              Curriculum
            </h2>
            <p className="caption mt-2 text-[11px]">
              {course.lessons.length} lessons ·{" "}
              {course.lessons.reduce((n, l) => n + l.durationMin, 0)} minutes total
            </p>
            <ol className="card mt-6 divide-y-2 divide-black overflow-hidden">
              {course.lessons.map((l, idx) => {
                const isFree = l.isPreview && !enrollment;
                return (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <span className="caption w-8 shrink-0 text-[13px]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{l.title}</span>
                        <span className="caption mt-1 block text-[11px]">{l.durationMin} min</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {l.isPreview ? (
                        <span className="caption rounded-full border-2 border-black px-2 py-0.5 text-[10px]">
                          Free preview
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 caption text-[10px]"
                          aria-label="Enroll to unlock"
                          title="Enroll to unlock"
                        >
                          <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true">
                            <rect x="1" y="6" width="10" height="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
                            <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                          Locked
                        </span>
                      )}
                      {isFree && (
                        <Link href={`/courses/${course.slug}/learn/${l.id}`} className="btn-secondary min-h-10 px-3 text-[13px]">
                          Preview
                        </Link>
                      )}
                      {enrollment && (
                        <Link href={`/courses/${course.slug}/learn/${l.id}`} className="btn-secondary min-h-10 px-3 text-[13px]">
                          Start
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Sticky price card */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6">
            <p className="caption">Enrollment</p>
            <p className="mt-4 font-display text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              {ngn(course.priceNgn)}
            </p>
            <ul className="mt-6 space-y-3 text-[14px] font-medium">
              <li className="flex items-start gap-3">
                <span className="mt-1 size-4 shrink-0 rounded-full bg-black" aria-hidden="true" />
                {course.lessons.length} practical lessons
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 size-4 shrink-0 rounded-full bg-black" aria-hidden="true" />
                Lifetime access, learn at your pace
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 size-4 shrink-0 rounded-full bg-black" aria-hidden="true" />
                Works on phone — Canva and Figma only
              </li>
            </ul>

            {enrollment ? (
              <Link href={`/courses/${course.slug}/learn`} className="btn-primary mt-8 w-full">
                Continue learning
              </Link>
            ) : (
              <>
                {previewLesson && (
                  <Link
                    href={`/courses/${course.slug}/learn/${previewLesson.id}`}
                    className="btn-secondary mt-8 w-full"
                  >
                    Watch free preview
                  </Link>
                )}
                <Link href={`/courses/${course.slug}/checkout`} className="btn-primary mt-4 w-full">
                  Enroll now
                </Link>
                {!user && (
                  <Link
                    href={`/login?next=/courses/${course.slug}/checkout`}
                    className="link mt-4 block text-center text-[14px]"
                  >
                    Sign in first
                  </Link>
                )}
              </>
            )}
            <p className="mt-4 text-[13px] leading-relaxed">
              One-time payment. Cards accepted — Nigeria and international.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
