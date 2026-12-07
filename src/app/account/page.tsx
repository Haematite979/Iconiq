import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ngn, formatDate } from "@/lib/format";
import { SignOutButton } from "@/components/sign-out-button";

export const metadata: Metadata = {
  title: "Account",
  description: "Your enrolled courses, learning progress and design inquiries.",
};

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  "in-progress": "In progress",
  done: "Done",
};

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    include: {
      course: {
        include: {
          lessons: { select: { id: true } },
          _count: { select: { lessons: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const progressRows = await db.lessonProgress.findMany({
    where: { userId: user.id },
    select: { lessonId: true },
  });
  const completedLessonIds = new Set(progressRows.map((r) => r.lessonId));

  const inquiries = await db.inquiry.findMany({
    where: { contact: { contains: user.email } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="caption">Account</p>
          <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            Hello, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-[15px]">{user.email}</p>
        </div>
        <SignOutButton className="btn-secondary" />
      </div>

      {/* My courses */}
      <section className="mt-14" aria-labelledby="my-courses">
        <h2 id="my-courses" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          My courses
        </h2>
        {enrollments.length === 0 ? (
          <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-[15px]">You have not enrolled in a course yet.</p>
            <Link href="/courses" className="btn-primary">
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {enrollments.map((e) => {
              const total = e.course._count.lessons;
              const done = e.course.lessons.filter((l) => completedLessonIds.has(l.id)).length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <article key={e.id} className="card p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="h3" style={{ fontFamily: "var(--font-display)" }}>
                      {e.course.title}
                    </h3>
                    <span className="caption shrink-0">{ngn(e.course.priceNgn)}</span>
                  </div>
                  <p className="caption mt-4 text-[11px]">
                    {done} of {total} lessons complete
                  </p>
                  <div className="progress-track mt-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${e.course.title} progress`}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[13px] font-semibold">{pct}%</p>
                  <Link href={`/courses/${e.course.slug}/learn`} className="btn-primary mt-6">
                    Continue learning
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* My inquiries */}
      <section className="mt-14" aria-labelledby="my-inquiries">
        <h2 id="my-inquiries" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          My inquiries
        </h2>
        {inquiries.length === 0 ? (
          <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-[15px]">No project inquiries yet. Have something in mind?</p>
            <Link href="/services" className="btn-primary">
              Start a project
            </Link>
          </div>
        ) : (
          <div className="card mt-6 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b-2 border-black">
                  <th scope="col" className="caption px-4 py-3">Design types</th>
                  <th scope="col" className="caption px-4 py-3">Brief</th>
                  <th scope="col" className="caption px-4 py-3">Sent</th>
                  <th scope="col" className="caption px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((i) => (
                  <tr key={i.id} className="border-b border-black last:border-b-0">
                    <td className="px-4 py-3 font-semibold">{i.types.split(",").join(", ")}</td>
                    <td className="max-w-[320px] truncate px-4 py-3">{i.brief}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(i.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border-2 border-black px-2.5 py-1 caption text-[11px]">
                        {STATUS_LABELS[i.status] ?? i.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
