import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { ngn } from "@/lib/format";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Learn design with iconiq courses: fundamentals in Canva and Figma, poster and flier design pro, and brand identity starter. Practical lessons, real client briefs.",
};

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const courses = await db.course.findMany({
    where: { published: true },
    orderBy: { sort: "asc" },
    include: { _count: { select: { lessons: true } } },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="caption">Courses</p>
      <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
        Learn the craft
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">
        Practical design courses built from real client work. Every course includes lesson notes,
        key points and practice briefs — finish one in a weekend and use it on a paid job the same
        week.
      </p>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {courses.map((c, i) => (
          <article key={c.id} className="card flex flex-col">
            <Link href={`/courses/${c.slug}`} className="relative block aspect-[16/10] border-b border-black">
              <Image
                src={c.coverImage}
                alt={`${c.title} course cover`}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                loading={i === 0 ? "eager" : "lazy"}
                className="object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col p-6">
              <span className="w-fit rounded-full bg-black px-2.5 py-1 caption text-[11px] text-white">Course</span>
              <h2 className="h3 mt-4" style={{ fontFamily: "var(--font-display)" }}>
                {c.title}
              </h2>
              <p className="mt-3 flex-1 text-[15px] leading-relaxed">{c.outcome}</p>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-black pt-4">
                <span className="text-[18px] font-bold">{ngn(c.priceNgn)}</span>
                <span className="caption text-[11px]">{c._count.lessons} lessons</span>
              </div>
              <Link href={`/courses/${c.slug}`} className="btn-primary mt-6">
                View course
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
