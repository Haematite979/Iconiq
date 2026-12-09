import Link from "next/link";
import Waves from "@/components/waves";

/** Small inline SVG icons for the segmented control + studio sidebar. */
function IconFlier({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <rect x="2.5" y="1.5" width="11" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 5h6M5 8h6M5 11h4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconPoster({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <rect x="2.5" y="1.5" width="11" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      <path d="M3.5 12.5l3.5-4 2.5 2.5 2-2 1.5 2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconLogo({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="5.4" y="5.4" width="5.2" height="5.2" fill="currentColor" />
    </svg>
  );
}

function IconOrders({ className }: { className?: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M3 2.5h10v11H3z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 6h4M6 8.5h4M6 11h2.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function IconFiles({ className }: { className?: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M3 13.5V4l2-2h8v11.5z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 7h5M5.5 9.5h5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function IconCourses({ className }: { className?: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M2 4.5 8 2l6 2.5L8 7z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 6.8v3.7c0 1 1.4 1.8 3 1.8s3-.8 3-1.8V6.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconReports({ className }: { className?: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M3 13.5v-5M8 13.5V2.5M13 13.5V7" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconCalendar({ className }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <rect x="2.5" y="3" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconArrow({ className }: { className?: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/** The big framed product visual: iconiq.studio dashboard in a browser frame. */
export function StudioMock() {
  return (
    <div className="rounded-3xl border border-black bg-white p-2 sm:p-3" aria-hidden="true">
      <div className="card overflow-hidden">
        {/* Browser chrome */}
        <div className="flex items-center gap-3 border-b border-black px-4 py-2.5">
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-black" />
            <span className="size-2.5 rounded-full bg-black" />
            <span className="size-2.5 rounded-full bg-black" />
          </span>
          <span className="ml-1 inline-flex items-center rounded-full border border-black px-3 py-0.5 text-[12px] font-semibold tracking-wide">
            iconiq.studio
          </span>
          <span className="ml-auto hidden gap-1.5 sm:flex">
            <span className="size-2.5 rounded-full border border-black" />
            <span className="size-2.5 rounded-full border border-black" />
          </span>
        </div>

        <div className="grid md:grid-cols-[176px_1fr] lg:grid-cols-[176px_1fr_248px]">
          {/* Sidebar */}
          <div className="hidden flex-col border-r border-black md:flex">
            {[
              { label: "Orders", icon: IconOrders, active: true },
              { label: "Files", icon: IconFiles, active: false },
              { label: "Courses", icon: IconCourses, active: false },
              { label: "Reports", icon: IconReports, active: false },
            ].map((item) => (
              <span
                key={item.label}
                className={`flex min-h-11 items-center gap-3 border-b border-black px-4 text-[13px] font-semibold first:border-t-0 last:border-b-0 ${
                  item.active ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                <item.icon />
                {item.label}
              </span>
            ))}
            <div className="mt-auto hidden p-4 md:block">
              <p className="caption text-[10px]">This week</p>
              <p className="mt-1 font-display text-[18px] font-bold" style={{ fontFamily: "var(--font-display)" }}>
                7 orders
              </p>
            </div>
          </div>

          {/* Canvas with poster */}
          <div className="hero-grid flex items-center justify-center p-6 sm:p-8">
            <div className="w-full max-w-[330px] overflow-hidden rounded-xl border border-black bg-white">
              <div className="flex items-center justify-between border-b border-black px-3 py-1.5">
                <span className="caption text-[10px]">Poster · A3</span>
                <span className="caption text-[10px]">100%</span>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="caption text-[10px]">AFROFEST 2026</span>
                  <span className="size-2.5 rounded-full bg-black" />
                </div>
                <p
                  className="mt-2 font-display text-[40px] font-bold leading-[0.92] tracking-tight sm:text-[46px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  AFRO
                  <br />
                  FEST
                </p>
                <p
                  className="mt-2 inline-block rounded-full bg-black px-3 py-1 font-display text-[22px] font-bold leading-none tracking-tight text-white sm:text-[26px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  12 OCT
                </p>
                <p
                  className="mt-2 font-display text-[20px] font-bold tracking-[0.22em] sm:text-[23px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  LAGOS
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-black pt-2.5">
                  <span className="caption text-[10px]">Tafawa Balewa Square</span>
                  <span className="caption text-[10px]">₦5,000</span>
                </div>
              </div>
            </div>
          </div>

          {/* Order panel */}
          <div className="hidden border-l border-black p-4 lg:block">
            <p className="caption">Order #221</p>
            <p className="h3 mt-2" style={{ fontFamily: "var(--font-display)" }}>
              Event flier
            </p>
            <span className="mt-3 inline-flex rounded-full border border-black px-2.5 py-1 caption text-[10px]">
              In progress
            </span>
            <div className="mt-4 flex items-center gap-2 text-[13px] font-semibold">
              <IconCalendar />
              Due Fri
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="caption text-[10px]">Progress</span>
                <span className="caption text-[10px]">65%</span>
              </div>
              <div className="progress-track mt-1.5" aria-hidden="true">
                <div className="progress-fill" style={{ width: "65%" }} />
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-[12px] font-medium">
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full border border-black bg-black" /> Brief approved
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full border border-black bg-black" /> Draft v2 sent
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full border border-black bg-white" /> Final files
              </li>
            </ul>
            <div className="mt-5 flex flex-col gap-2">
              <span className="btn-primary min-h-10 px-4 text-[12px]">Message client</span>
              <span className="btn-secondary min-h-10 px-4 text-[12px]">View files</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Landing hero: announcement pill, two-line headline, CTAs, segmented control, product visual. */
export function Hero() {
  const segments = [
    { href: "/services#fliers", label: "Fliers", icon: IconFlier },
    { href: "/services#posters", label: "Posters", icon: IconPoster },
    { href: "/services#logos", label: "Logos", icon: IconLogo },
  ];

  return (
    <section
      className="relative overflow-hidden border-b border-black bg-black text-white"
      style={{ marginTop: "calc(-1 * var(--nav-space))" }}
    >
      {/* Animated, pointer-reactive wave field — classic React Bits Waves:
          sparse solid horizontal lines flowing over the navy field. */}
      <Waves
        className="pointer-events-none absolute inset-0 h-full w-full"
        lineColor="#ffffff"
        spacing={38}
        amplitude={30}
        twist={0.5}
        speed={1.2}
        mouseRadius={175}
        mouseStrength={1}
        lineStyle="solid"
        rotation={0}
      />

      {/* Soft navy veil so the copy stays readable while the wave field
          stays clearly visible across the whole hero. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 58% 48% at 50% 32%, rgba(3,4,94,0.52) 0%, rgba(3,4,94,0.24) 55%, rgba(3,4,94,0) 100%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-[calc(var(--nav-space)+36px)] text-center sm:px-6 sm:pb-20 sm:pt-[calc(var(--nav-space)+44px)]">
        {/* Announcement pill */}
        <Link
          href="/courses/design-fundamentals"
          className="inline-flex min-h-12 items-center gap-0 overflow-hidden rounded-full bg-white text-[14px] font-semibold text-black"
        >
          <span className="flex h-12 items-center bg-black px-3 caption text-white">New</span>
          <span className="px-4">Design Fundamentals enrollment is open</span>
          <span className="pr-4">
            <IconArrow />
          </span>
        </Link>

        {/* Headline */}
        <h1 className="display mx-auto mt-8" style={{ fontFamily: "var(--font-display)" }}>
          Design that sells.
          <br />
          Courses that teach.
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed sm:text-[17px]">
          Fliers, posters, cards and more. Pick a design type, message me on WhatsApp, and
          learn the craft with iconiq courses.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link href="/services" className="btn-white">
            Hire me
          </Link>
          <Link href="/courses" className="btn-outline-white">
            Browse courses
          </Link>
        </div>

        {/* Segmented control */}
        <div className="mx-auto mt-10 inline-flex flex-col overflow-hidden rounded-2xl border border-white sm:flex-row">
          {segments.map((s, i) => (
            <Link
              key={s.label}
              href={s.href}
              className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 px-6 text-[14px] font-semibold transition-colors hover:bg-white hover:text-black ${
                i > 0 ? "border-t border-white sm:border-l sm:border-t-0" : ""
              }`}
            >
              <s.icon />
              {s.label}
            </Link>
          ))}
        </div>

        {/* Product visual */}
        <div className="mx-auto mt-16 max-w-4xl text-left">
          <StudioMock />
        </div>
      </div>
    </section>
  );
}
