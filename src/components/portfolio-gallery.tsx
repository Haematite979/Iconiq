"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

export type PortfolioCard = {
  id: string;
  title: string;
  type: string;
  imageUrl: string;
};

/** Portfolio grid with pill filter chips + a white lightbox modal. */
export function PortfolioGallery({ items }: { items: PortfolioCard[] }) {
  const types = useMemo(() => Array.from(new Set(items.map((i) => i.type))), [items]);
  const [filter, setFilter] = useState<string>("All");
  const [open, setOpen] = useState<PortfolioCard | null>(null);

  const visible = filter === "All" ? items : items.filter((i) => i.type === filter);

  // Close on Escape; lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Filter portfolio by design type">
        {["All", ...types].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            aria-pressed={filter === t}
            className={`chip ${filter === t ? "chip-active" : ""}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {visible.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOpen(item)}
            className="card group overflow-hidden text-left"
            aria-label={`View ${item.title} full size`}
          >
            <span className="relative block aspect-[4/3] border-b border-black">
              <Image
                src={item.imageUrl}
                alt={item.title}
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                loading={i === 0 ? "eager" : "lazy"}
                className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </span>
            <span className="flex items-center justify-between gap-3 p-4">
              <span className="text-[14px] font-semibold leading-snug">{item.title}</span>
              <span className="caption shrink-0 text-[11px]">{item.type}</span>
            </span>
          </button>
        ))}
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(255,255,255,0.92)" }}
          onClick={() => setOpen(null)}
        >
          <div
            className="card relative max-h-full w-full max-w-4xl overflow-auto scroll-thin"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black px-4 py-3">
              <div>
                <h2 className="h3" style={{ fontFamily: "var(--font-display)" }}>
                  {open.title}
                </h2>
                <p className="caption mt-1 text-[11px]">{open.type}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="inline-flex size-12 items-center justify-center rounded-full border border-black bg-white text-black hover:bg-black hover:text-white"
                aria-label="Close"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2.5" />
                </svg>
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full">
              <Image
                src={open.imageUrl}
                alt={`${open.title} — full view`}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
