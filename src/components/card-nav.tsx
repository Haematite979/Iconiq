"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";

export type CardNavLink = { label: string; href: string };
export type CardNavItem = { label: string; description: string; links: CardNavLink[] };

export type CardNavProps = {
  /** Logo: a URL string renders an <img>, any node renders as-is. */
  logo?: React.ReactNode;
  logoAlt?: string;
  logoHref?: string;
  items: CardNavItem[];
  cta?: { label: string; href: string };
  /** How cards animate in when the panel opens. */
  cardEffect?: "rise" | "unfold" | "fade";
  /** Open a card on click or on hover. */
  openOn?: "click" | "hover";
  signedIn?: boolean;
  ariaLabel?: string;
};

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="M1.5 3.75 6 8.25l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * Card navigation (React Bits "CardNav" pattern, rebuilt in the iconiq
 * black & white design system): clicking a nav item drops a full-width
 * panel of cards below the bar — one card per item, with the selected
 * item's card inverted to black. Links close the panel; Escape, outside
 * clicks and route changes close it too. On mobile the same cards stack
 * under a hamburger with the auth/CTA block at the bottom.
 */
export default function CardNav({
  logo,
  logoAlt = "Logo",
  logoHref = "/",
  items,
  cta,
  cardEffect = "rise",
  openOn = "click",
  signedIn = false,
  ariaLabel = "Main",
}: CardNavProps) {
  const pathname = usePathname();
  const [active, setActive] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = active !== null;

  const closeAll = () => {
    setActive(null);
    setMobileOpen(false);
  };

  const toggleItem = (i: number) => {
    setActive((cur) => (cur === i ? null : i));
  };

  const openItem = (i: number) => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setActive(i);
  };

  const scheduleClose = () => {
    if (openOn !== "hover") return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setActive(null), 150);
  };

  // Route changes and link clicks close everything.
  useEffect(() => {
    closeAll();
  }, [pathname]);

  // Escape and outside clicks close the panels.
  useEffect(() => {
    if (!open && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeAll();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, mobileOpen]);

  useEffect(
    () => () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    },
    [],
  );

  const effectClass = (shown: boolean, i: number) => {
    const delay = shown ? { transitionDelay: `${i * 60}ms` } : { transitionDelay: "0ms" };
    if (cardEffect === "fade") {
      return { className: `opacity-0 transition-opacity duration-300 ease-out ${shown ? "opacity-100" : ""}`, style: delay };
    }
    if (cardEffect === "unfold") {
      return {
        className: `origin-top opacity-0 transition-all duration-300 ease-out ${shown ? "scale-y-100 opacity-100" : "scale-y-0"}`,
        style: delay,
      };
    }
    return {
      className: `translate-y-4 opacity-0 transition-all duration-300 ease-out ${shown ? "translate-y-0 opacity-100" : ""}`,
      style: delay,
    };
  };

  const renderCard = (item: CardNavItem, i: number, shown: boolean) => {
    const isSelected = active === i;
    const fx = effectClass(shown, i);
    return (
      <article
        key={item.label}
        className={`flex flex-col border-2 border-black p-5 ${isSelected ? "bg-black text-white" : "bg-white"} ${fx.className}`}
        style={fx.style}
      >
        <h3 className="h3" style={{ fontFamily: "var(--font-display)" }}>
          {item.label}
        </h3>
        <p className="mt-2 text-[14px] leading-snug">{item.description}</p>
        <ul className="mt-4 flex flex-col gap-1">
          {item.links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={closeAll}
                className="inline-flex min-h-9 items-center gap-2 text-[14px] font-semibold underline-offset-4 hover:underline hover:decoration-2"
              >
                <ArrowIcon />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </article>
    );
  };

  const auth = signedIn ? (
    <>
      <Link href="/account" className="btn-ghost">
        Account
      </Link>
      <SignOutButton />
    </>
  ) : (
    <Link href="/login" className="btn-ghost">
      Log in
    </Link>
  );

  return (
    <header ref={rootRef} className="sticky top-0 z-40 border-b-2 border-black bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Logo */}
        <Link href={logoHref} aria-label={logoAlt} className="shrink-0">
          {typeof logo === "string" ? <img src={logo} alt={logoAlt} className="block h-11 w-auto" /> : logo}
        </Link>

        {/* Desktop items */}
        <nav aria-label={ariaLabel} className="hidden items-center gap-8 md:flex">
          {items.map((item, i) => {
            const isOpen = active === i;
            return (
              <button
                key={item.label}
                type="button"
                aria-expanded={isOpen}
                aria-controls="card-nav-panel"
                onClick={() => toggleItem(i)}
                onMouseEnter={openOn === "hover" ? () => openItem(i) : undefined}
                className={`inline-flex items-center gap-1.5 text-[15px] font-semibold underline-offset-4 hover:underline hover:decoration-2 ${
                  isOpen ? "underline decoration-2" : ""
                }`}
              >
                {item.label}
                <Chevron open={isOpen} />
              </button>
            );
          })}
        </nav>

        {/* Desktop auth + CTA */}
        <div className="hidden items-center gap-3 md:flex">
          {auth}
          {cta && (
            <Link href={cta.href} className="btn-primary">
              {cta.label}
            </Link>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-controls="card-nav-mobile"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex size-12 items-center justify-center border-2 border-black bg-white text-black md:hidden"
        >
          {mobileOpen ? (
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          ) : (
            <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
              <path d="M0 1h20M0 7h20M0 13h20" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          )}
        </button>
      </div>

      {/* Desktop card panel */}
      <div
        id="card-nav-panel"
        role="region"
        aria-label="Menu"
        aria-hidden={!open}
        className={`absolute inset-x-0 top-full hidden border-b-2 border-black bg-white transition-[grid-template-rows,visibility] duration-300 ease-out md:grid ${
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {items.map((item, i) => renderCard(item, i, open))}
          </div>
        </div>
      </div>

      {/* Mobile panel: stacked cards + auth/CTA */}
      <div
        id="card-nav-mobile"
        role="region"
        aria-label="Menu"
        aria-hidden={!mobileOpen}
        className={`absolute inset-x-0 top-full grid border-b-2 border-black bg-white transition-[grid-template-rows,visibility] duration-300 ease-out ${
          mobileOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
        } md:hidden`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-4 p-4 sm:px-6">
            {items.map((item, i) => renderCard(item, i, mobileOpen))}
            <div className="mt-2 flex flex-col gap-3">
              {auth}
              {cta && (
                <Link href={cta.href} onClick={closeAll} className="btn-primary w-full">
                  {cta.label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
