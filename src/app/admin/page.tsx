import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ngn, formatDate } from "@/lib/format";
import { AdminInquiries } from "@/components/admin/admin-inquiries";
import { AdminServices } from "@/components/admin/admin-services";
import { AdminPortfolioItems } from "@/components/admin/admin-portfolio";
import { AdminCourses } from "@/components/admin/admin-courses";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

export default async function AdminPage() {
  const user = await getSessionUser();
  // Role check happens here (middleware only guards the cookie). Non-admins get a 404.
  if (!user || user.role !== "ADMIN") notFound();

  const [inquiries, services, portfolio, courses, orders, tiles] = await Promise.all([
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    db.service.findMany({ orderBy: { sort: "asc" } }),
    db.portfolioItem.findMany({ orderBy: { sort: "asc" } }),
    db.course.findMany({
      orderBy: { sort: "asc" },
      include: { lessons: { orderBy: { sort: "asc" } } },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { user: { select: { name: true, email: true } }, course: { select: { title: true, slug: true } } },
    }),
    Promise.all([
      db.inquiry.count({ where: { status: "new" } }),
      db.enrollment.count(),
      db.order.aggregate({ where: { status: "paid" }, _sum: { amountNgn: true } }),
      db.lessonProgress.count(),
    ]),
  ]);

  const [newInquiries, totalEnrollments, revenueSum, completedLessons] = tiles;

  const tilesData = [
    { label: "New inquiries", value: String(newInquiries) },
    { label: "Total enrollments", value: String(totalEnrollments) },
    { label: "Revenue (paid)", value: ngn(revenueSum._sum.amountNgn ?? 0) },
    { label: "Lessons completed", value: String(completedLessons) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="caption">Admin</p>
      <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
        Studio dashboard
      </h1>
      <p className="mt-3 text-[15px]">
        Signed in as {user.name} ({user.email}).
      </p>

      {/* Tiles */}
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Dashboard overview">
        {tilesData.map((t) => (
          <div key={t.label} className="card p-6">
            <p className="caption text-[11px]">{t.label}</p>
            <p className="mt-3 font-display text-3xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              {t.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sections */}
      <section id="admin-inquiries" className="mt-16 scroll-mt-24" aria-labelledby="admin-inquiries-h">
        <h2 id="admin-inquiries-h" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          Inquiries
        </h2>
        <AdminInquiries
          inquiries={inquiries.map((i) => ({
            id: i.id,
            name: i.name,
            contact: i.contact,
            brief: i.brief,
            types: i.types,
            deadline: i.deadline ? i.deadline.toISOString() : null,
            budget: i.budget,
            preferredChannel: i.preferredChannel,
            status: i.status,
            createdAt: i.createdAt.toISOString(),
          }))}
        />
      </section>

      <section id="admin-orders" className="mt-16" aria-labelledby="admin-orders-h">
        <h2 id="admin-orders-h" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          Orders &amp; enrollments
        </h2>
        {orders.length === 0 ? (
          <p className="card mt-4 p-6 text-[15px]">No orders yet.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b-2 border-black">
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Ref</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Student</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Course</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Amount</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Provider</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Status</th>
                  <th scope="col" className="caption px-4 py-3 text-[11px] text-left">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-black last:border-b-0">
                    <td className="px-4 py-3 font-mono text-[13px]">{o.ref}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{o.user.name}</span>
                      <span className="mt-1 block text-[13px]">{o.user.email}</span>
                    </td>
                    <td className="px-4 py-3">{o.course.title}</td>
                    <td className="whitespace-nowrap px-4 py-3">{ngn(o.amountNgn)}</td>
                    <td className="px-4 py-3 capitalize">{o.provider}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border-2 border-black px-2.5 py-1 caption text-[11px] ${o.status === "paid" ? "bg-black text-white" : ""}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="admin-services" className="mt-16" aria-labelledby="admin-services-h">
        <h2 id="admin-services-h" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          Services
        </h2>
        <AdminServices services={services} />
      </section>

      <section id="admin-portfolio" className="mt-16" aria-labelledby="admin-portfolio-h">
        <h2 id="admin-portfolio-h" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          Portfolio
        </h2>
        <AdminPortfolioItems items={portfolio} />
      </section>

      <section id="admin-courses" className="mt-16" aria-labelledby="admin-courses-h">
        <h2 id="admin-courses-h" className="h2" style={{ fontFamily: "var(--font-display)" }}>
          Courses &amp; lessons
        </h2>
        <AdminCourses
          courses={courses.map((c) => ({
            id: c.id,
            slug: c.slug,
            title: c.title,
            outcome: c.outcome,
            priceNgn: c.priceNgn,
            coverImage: c.coverImage,
            published: c.published,
            sort: c.sort,
            lessons: c.lessons.map((l) => ({
              id: l.id,
              title: l.title,
              durationMin: l.durationMin,
              isPreview: l.isPreview,
              body: l.body,
              videoUrl: l.videoUrl,
              sort: l.sort,
            })),
          }))}
        />
      </section>

      <p className="mt-16 text-[14px]">
        <Link href="/" className="link">
          Back to the site
        </Link>
      </p>
    </div>
  );
}
