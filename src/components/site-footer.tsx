import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { CONTACT_EMAIL, whatsappLink } from "@/lib/site";
import AsciiCanvas, { FOOTER_ASCII_BG } from "@/components/ascii-canvas";

/** Footer with the 21st.dev "aafs bg" dither effect as its living background. */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-black text-white">
      <AsciiCanvas
        src="/images/footer-studio.jpg"
        config={FOOTER_ASCII_BG}
        className="absolute inset-0 h-full w-full"
      />
      {/* Legibility scrim over the animated backdrop. Kept pure black (not the
          primary token) and kept light so the green dither texture still
          reads clearly. */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.22) 50%, rgba(0,0,0,0.42) 100%)",
        }}
      />
      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="caption text-white">Next project</p>
            <p
              className="mt-4 max-w-xl font-display text-4xl font-bold leading-[1.05] sm:text-5xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Let&apos;s make something.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/services" className="btn-white">
                Start a project
              </Link>
              <Link href="/courses" className="btn-outline-white">
                Browse courses
              </Link>
            </div>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-16 gap-y-3 text-[15px]">
            <Link href="/services" className="w-fit text-white underline decoration-2 underline-offset-4">
              Services
            </Link>
            <Link href="/portfolio" className="w-fit text-white underline decoration-2 underline-offset-4">
              Portfolio
            </Link>
            <Link href="/courses" className="w-fit text-white underline decoration-2 underline-offset-4">
              Courses
            </Link>
            <Link href="/account" className="w-fit text-white underline decoration-2 underline-offset-4">
              Account
            </Link>
            <a
              href={whatsappLink("Hello Shina! I found you on iconiq.design.")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit text-white underline decoration-2 underline-offset-4"
            >
              WhatsApp
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="w-fit text-white underline decoration-2 underline-offset-4"
            >
              Email
            </a>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-6 border-t border-white pt-8 sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-3">
            <LogoMark size={36} invert />
            <span className="font-display text-[22px] font-bold leading-none" style={{ fontFamily: "var(--font-display)" }}>
              iconiq<span aria-hidden="true">.</span>
            </span>
          </span>
          <p className="caption text-white">© 2026 iconiq. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
