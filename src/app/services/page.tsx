import { Suspense } from "react";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { ServicesSelector } from "@/components/services-selector";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Fliers, posters, business cards, logos, social media posts, banners, invitations and brochures — pick one or several and start your project with Shina.",
};

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const services = await db.service.findMany({
    where: { hidden: false },
    orderBy: { sort: "asc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 pb-40 sm:px-6 sm:py-16 sm:pb-48">
      <p className="caption">Services</p>
      <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
        Pick what you need
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">
        Select one or several design types, then continue to the inquiry. Selected cards invert —
        tap again to remove.
      </p>

      <div className="mt-12">
        <Suspense fallback={null}>
          <ServicesSelector
            services={services.map((s) => ({
              id: s.id,
              slug: s.slug,
              name: s.name,
              description: s.description,
              priceNgn: s.priceNgn,
              quoteOnRequest: s.quoteOnRequest,
              imageUrl: s.imageUrl,
            }))}
          />
        </Suspense>
      </div>
    </div>
  );
}
