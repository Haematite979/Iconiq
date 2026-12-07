import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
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

/** Sticky site header: CardNav bar with expandable cards, session-aware CTAs. */
export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <CardNav
      logo={<Logo />}
      logoAlt="iconiq — home"
      logoHref="/"
      items={NAV_ITEMS}
      cta={{ label: "Hire me", href: "/services" }}
      cardEffect="rise"
      openOn="click"
      signedIn={Boolean(user)}
    />
  );
}
