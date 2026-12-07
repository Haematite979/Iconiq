import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/services`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/portfolio`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/courses`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/inquiry`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/login`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/signup`, changeFrequency: "monthly", priority: 0.3 },
  ];

  let courseRoutes: MetadataRoute.Sitemap = [];
  try {
    const courses = await db.course.findMany({
      where: { published: true },
      select: { slug: true },
    });
    courseRoutes = courses.map((c) => ({
      url: `${BASE}/courses/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {
    // DB not reachable at build time: static routes only.
  }

  return [...staticRoutes, ...courseRoutes];
}
