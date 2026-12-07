import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { Hero } from "@/components/hero";
import { ngn, priceLabel } from "@/lib/format";

export const metadata: Metadata = {
  title: "iconiq. — Design services & courses by Shina",
  description:
    "Hire Shina for fliers, posters, cards and more, then learn the craft with iconiq design courses. Black-and-white design from Lagos, Nigeria.",
};

export const dynamic = "force-dynamic";

const TESTIMONIALS = [
  {
    quote:
      "Shina turned my crowded brief into one clean flier — tickets sold out in nine days.",
    name: "Chidinma O.",
    role: "Event organiser · AfroFest Lagos",
  },
  {
    quote:
      "The brand kit paid for itself in a month. Customers finally take my invoices seriously.",
    name: "Emeka N.",
    role: "Founder · Kudi Microfinance",
  },
  {
    quote:
      "The poster course is the real thing. I made back the fee with two church programme jobs.",
    name: "Tolu A.",
    role: "Volunteer designer · Grace Assembly",
  },
];

function SectionHead({
  caption,
  title,
  action,
}: {
  caption: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="caption">{caption}</p>
        <h2 className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export default async function LandingPage() {
  const [services, portfolio, courses] = await Promise.all([
    db.service.findMany({ where: { hidden: false }, orderBy: { sort: "asc" } }),
    db.portfolioItem.findMany({ where: { hidden: false }, orderBy: { sort: "asc" }, take: 6 }),
    db.course.findMany({
      where: { published: true },
      orderBy: { sort: "asc" },
      take: 3,
      include: { _count: { select: { lessons: true } } },
    }),
  ]);

  return (
    <>
      <Hero />

      {/* 1 · Services preview */}
      <section className="border-b-2 border-black" aria-labelledby="services-preview">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <SectionHead
            caption="Services"
            title="Pick what you need"
            action={
              <Link href="/services" className="link text-[15px]">
                See all services
              </Link>
            }
          />
          <div id="services-preview" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {services.map((s) => (
              <article key={s.id} className="card flex flex-col">
                <Link href={`/inquiry?types=${s.slug}`} className="relative block aspect-[4/3] border-b-2 border-black">
                  <Image
                    src={s.imageUrl}
                    alt={`${s.name} design sample`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="h3" style={{ fontFamily: "var(--font-display)" }}>
                    {s.name}
                  </h3>
                  <p className="mt-2 flex-1 text-[14px] leading-snug">{s.description}</p>
                  <p className="caption mt-3">{priceLabel(s)}</p>
                  <Link href={`/inquiry?types=${s.slug}`} className="btn-secondary mt-4 min-h-11 px-4 text-[13px]">
                    Select
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 2 · Inverted CTA band */}
      <section className="border-b-2 border-black bg-black text-white" aria-labelledby="cta-band">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-4 py-16 sm:px-6 sm:py-20">
          <h2
            id="cta-band"
            className="h2 max-w-md"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Ready to start your project?
          </h2>
          <Link href="/services" className="btn-white">
            Start a project
          </Link>
        </div>
      </section>

      {/* 3 · Portfolio highlights */}
      <section className="border-b-2 border-black" aria-labelledby="portfolio-preview">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <SectionHead
            caption="Portfolio"
            title="Recent work"
            action={
              <Link href="/portfolio" className="btn-secondary">
                View all work
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {portfolio.map((p) => (
              <Link
                key={p.id}
                href="/portfolio"
                className="card group block overflow-hidden"
                aria-label={`${p.title} — ${p.type}`}
              >
                <span className="relative block aspect-[4/3] border-b-2 border-black">
                  <Image
                    src={p.imageUrl}
                    alt={p.title}
                    fill
                    sizes="(max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                </span>
                <span className="flex items-center justify-between gap-3 p-4">
                  <span className="text-[14px] font-semibold leading-snug">{p.title}</span>
                  <span className="caption shrink-0 text-[11px]">{p.type}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Courses preview */}
      <section className="border-b-2 border-black" aria-labelledby="courses-preview">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <SectionHead
            caption="Courses"
            title="Learn the craft"
            action={
              <Link href="/courses" className="link text-[15px]">
                All courses
              </Link>
            }
          />
          <div className="grid gap-4 md:grid-cols-3">
            {courses.map((c) => (
              <article key={c.id} className="card flex flex-col">
                <Link href={`/courses/${c.slug}`} className="relative block aspect-[16/10] border-b-2 border-black">
                  <Image
                    src={c.coverImage}
                    alt={`${c.title} course cover`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <span className="w-fit rounded-full bg-black px-2.5 py-1 caption text-[11px] text-white">Course</span>
                  <h3 className="h3 mt-3" style={{ fontFamily: "var(--font-display)" }}>
                    {c.title}
                  </h3>
                  <p className="mt-2 flex-1 text-[14px] leading-snug">{c.outcome}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-[16px] font-bold">{ngn(c.priceNgn)}</span>
                    <span className="caption text-[11px]">{c._count.lessons} lessons</span>
                  </div>
                  <Link href={`/courses/${c.slug}`} className="btn-primary mt-4 min-h-11 px-4 text-[13px]">
                    View course
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · About */}
      <section id="about" className="border-b-2 border-black" aria-labelledby="about-heading">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="caption">About</p>
            <h2 id="about-heading" className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
              Shina, designer in Lagos
            </h2>
            <div className="mt-6 space-y-4 text-[16px] leading-relaxed">
              <p>
                I&apos;m Shina — a graphic designer working with small businesses, events and
                churches across Lagos. For eight years I&apos;ve made fliers, posters, cards and
                brand marks that have to earn attention on a wall, on a stage and inside a
                WhatsApp status.
              </p>
              <p>
                I also teach what I do. iconiq courses turn real client work into practical
                lessons — no theory without practice, and everything you learn, you can use on a
                paid job the same week.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/services" className="btn-primary">
                Work with me
              </Link>
              <Link href="/courses" className="btn-secondary">
                Take a course
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 border-black">
            <Image
              src="/images/portfolio/logos.jpg"
              alt="Logo marks designed by Shina for Nigerian brands"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6 · Testimonials */}
      <section aria-labelledby="testimonials-heading">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="caption">Testimonials</p>
          <h2 id="testimonials-heading" className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            What clients and students say
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="card flex flex-col p-6">
                <blockquote className="flex-1 text-[16px] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 border-t-2 border-black pt-4">
                  <span className="text-[15px] font-bold">{t.name}</span>
                  <span className="caption mt-1 block text-[11px]">{t.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
