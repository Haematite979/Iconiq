import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { getSessionUser } from "@/lib/auth";
import { MobileLogo, MobileNav, type NavLink } from "@/components/mobile-nav";
import { SignOutButton } from "@/components/sign-out-button";

const NAV_LINKS: NavLink[] = [
  { href: "/services", label: "Services" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/courses", label: "Courses" },
  { href: "/#about", label: "About" },
];

/** Sticky site header: white bar, 2px black bottom border, session-aware CTAs. */
export async function SiteHeader() {
  const user = await getSessionUser();
  const signedIn = Boolean(user);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-black bg-white">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="iconiq — home" className="shrink-0">
          <span className="hidden items-center gap-3 md:inline-flex">
            <LogoMark size={44} />
            <span className="font-display text-[26px] font-bold leading-none tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              iconiq<span aria-hidden="true">.</span>
            </span>
          </span>
          <span className="md:hidden">
            <MobileLogo />
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[15px] font-semibold no-underline hover:underline hover:decoration-2 hover:underline-offset-4"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {signedIn ? (
            <>
              <Link href="/account" className="btn-ghost">
                Account
              </Link>
              <SignOutButton />
              <Link href="/services" className="btn-primary">
                Hire me
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/services" className="btn-primary">
                Hire me
              </Link>
            </>
          )}
        </div>

        <MobileNav links={NAV_LINKS} signedIn={signedIn} />
      </div>
    </header>
  );
}
