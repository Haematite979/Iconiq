"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/logo";

export type NavLink = { href: string; label: string };

/**
 * Mobile navigation: a hamburger that opens a full-width white slide-down
 * panel (2px borders) with all links + both CTAs.
 */
export function MobileNav({
  links,
  signedIn,
}: {
  links: NavLink[];
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="inline-flex size-12 items-center justify-center border-2 border-black bg-white text-black"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        ) : (
          <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
            <path d="M0 1h20M0 7h20M0 13h20" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        )}
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="absolute inset-x-0 top-full z-50 border-b-2 border-black bg-white"
        >
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href} className="border-b-2 border-black first:border-t-2">
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center px-6 text-[16px] font-semibold"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 p-6">
            {signedIn ? (
              <>
                <Link href="/account" onClick={() => setOpen(false)} className="btn-secondary w-full">
                  Account
                </Link>
                <Link href="/" onClick={() => setOpen(false)} className="btn-primary w-full">
                  Hire me
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                  Log in
                </Link>
                <Link href="/services" onClick={() => setOpen(false)} className="btn-primary w-full">
                  Hire me
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

/** Small square glyph used inside the mobile bar (keeps logo compact). */
export function MobileLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={36} />
      <span className="font-display text-[24px] font-bold leading-none" style={{ fontFamily: "var(--font-display)" }}>
        iconiq<span aria-hidden="true">.</span>
      </span>
    </span>
  );
}
