import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import CardNav, { type CardNavItem } from "@/components/card-nav";

const NAV_ITEMS: CardNavItem[] = [
  {
    label: "Services",
    description: "Pick a design type, message me on WhatsApp.",
    links: [
      { label: "Fliers", href: "/services#fliers" },
      { label: "Posters", href: "/services#posters" },
      { label: "Logos", href: "/services#logos" },
      { label: "All services", href: "/services" },
    ],
  },
  {
    label: "Portfolio",
    description: "Selected work from the last few years.",
    links: [
      { label: "Recent work", href: "/portfolio" },
      { label: "Commission a piece", href: "/inquiry" },
    ],
  },
  {
    label: "Courses",
    description: "Learn the craft with practical iconiq lessons.",
    links: [
      { label: "All courses", href: "/courses" },
      { label: "Design Fundamentals", href: "/courses/design-fundamentals" },
    ],
  },
  {
    label: "Contact",
    description: "Say hello — I read everything.",
    links: [
      { label: "Start a project", href: "/inquiry" },
      { label: "About Shina", href: "/#about" },
    ],
  },
];

/** Fixed floating CardNav: glass pill with centered logo, session pills, CTA. */
export async function SiteHeader() {
  const user = await getSessionUser();

  const secondary = user ? (
    <>
      <Link href="/account" className="card-nav__ghost">
        Account
      </Link>
      <SignOutButton className="card-nav__ghost" />
    </>
  ) : (
    <Link href="/login" className="card-nav__ghost">
      Log in
    </Link>
  );

  return (
    <CardNav
      className="card-nav--fixed"
      logo={<Logo invert />}
      logoAlt="iconiq — home"
      logoHref="/"
      items={NAV_ITEMS}
      cta={{ label: "Hire me", href: "/services" }}
      secondary={secondary}
      cardEffect="rise"
      openOn="click"
      ariaLabel="Main"
    />
  );
}
