import type { Metadata } from "next";
import { db } from "@/lib/db";
import { InquiryForm } from "@/components/inquiry-form";

export const metadata: Metadata = {
  title: "Start a project",
  description:
    "Tell Shina what you need — pick design types, add a brief and deadline, and get a reply on WhatsApp or email within a few hours.",
};

export const dynamic = "force-dynamic";

export default async function InquiryPage({
  searchParams,
}: {
  searchParams: Promise<{ types?: string }>;
}) {
  const { types } = await searchParams;
  const services = await db.service.findMany({
    where: { hidden: false },
    orderBy: { sort: "asc" },
    select: { slug: true, name: true },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="caption">Inquiry</p>
      <h1 className="h1 mt-3" style={{ fontFamily: "var(--font-display)" }}>
        Tell me about your project
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">
        Short form, no account needed. After you save it, you can send the same details on
        WhatsApp or email with one tap.
      </p>

      <div className="mt-12">
        <InquiryForm
          services={services}
          initialTypes={(types ?? "").split(",").filter(Boolean)}
        />
      </div>
    </div>
  );
}
