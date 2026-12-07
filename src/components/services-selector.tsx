"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { priceLabel, ngn } from "@/lib/format";

export type ServiceCard = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceNgn: number | null;
  quoteOnRequest: boolean;
  imageUrl: string;
};

/**
 * Multi-select services grid. Selection state lives in the URL query
 * (?types=a,b) so it can be shared and preselected from anywhere.
 */
export function ServicesSelector({ services }: { services: ServiceCard[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selected = useMemo(() => {
    const raw = searchParams.get("types") ?? "";
    const set = new Set(raw.split(",").filter(Boolean));
    return set;
  }, [searchParams]);

  function toggle(slug: string) {
    const next = new Set(selected);
    if (next.has(slug)) {
      next.delete(slug);
    } else {
      next.add(slug);
    }
    const q = Array.from(next).join(",");
    router.replace(q ? `/services?types=${q}${window.location.hash}` : "/services", {
      scroll: false,
    });
  }

  const count = selected.size;
  const selectedSlugs = Array.from(selected);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {services.map((s, i) => {
          const isSelected = selected.has(s.slug);
          return (
            <article
              key={s.id}
              id={s.slug}
              className={`flex flex-col scroll-mt-24 ${
                isSelected ? "card-invert border-black bg-black text-white" : "card"
              }`}
              aria-pressed={isSelected}
            >
              <div className="relative aspect-[4/3] border-b border-black">
                <Image
                  src={s.imageUrl}
                  alt={`${s.name} design sample`}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  loading={i === 0 ? "eager" : "lazy"}
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="h3" style={{ fontFamily: "var(--font-display)" }}>
                    {s.name}
                  </h2>
                  {isSelected && (
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                      <rect x="1" y="1" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" />
                      <path d="M4 9.5 8 13.5 14.5 5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                    </svg>
                  )}
                </div>
                <p className="mt-2 flex-1 text-[14px] leading-snug">{s.description}</p>
                <p className="caption mt-3">{priceLabel(s)}</p>
                <button
                  type="button"
                  onClick={() => toggle(s.slug)}
                  className={`mt-4 inline-flex min-h-12 items-center justify-center rounded-full border px-4 text-[14px] font-semibold transition-colors ${
                    isSelected
                      ? "border-white bg-black text-white hover:bg-white hover:text-black"
                      : "border-black bg-white text-black hover:bg-black hover:text-white"
                  }`}
                >
                  {isSelected ? "Remove" : "Select"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Sticky selection bar */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <p className="text-[15px] font-semibold">
              {count} selected
              <span className="caption ml-3 hidden sm:inline">{selectedSlugs.join(", ")}</span>
            </p>
            <Link
              href={`/inquiry?types=${selectedSlugs.join(",")}`}
              className="btn-primary"
              data-testid="continue-to-inquiry"
            >
              Continue to inquiry
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

/** Small helper so the price label still formats in client context. */
export function ServicePrice({ service }: { service: ServiceCard }) {
  return <span>{service.priceNgn !== null ? ngn(service.priceNgn) : "Quote on request"}</span>;
}
