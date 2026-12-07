import type { Metadata } from "next";
import { db } from "@/lib/db";
import { PortfolioGallery } from "@/components/portfolio-gallery";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Recent design work by Shina — fliers, posters, invitations, logos, banners, cards and brochures for Lagos brands, events and churches.",
};

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const items = await db.portfolioItem.findMany({
    where: { hidden: false },
    orderBy: { sort: "asc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="caption">Portfolio</p>
      <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
        Recent work
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">
        Real jobs for real clients. Filter by design type, and tap any piece to view it full size.
      </p>

      <div className="mt-10">
        <PortfolioGallery
          items={items.map((i) => ({ id: i.id, title: i.title, type: i.type, imageUrl: i.imageUrl }))}
        />
      </div>
    </div>
  );
}
