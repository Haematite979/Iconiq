/* Insert the 10 new portfolio items into the runtime DB (idempotent by title). */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const items = [
  { title: "Iconiq gradient wordmark", type: "Logos", imageUrl: "/images/portfolio/iconiq-gradient-wordmark.jpg", sort: 11 },
  { title: "Iconiq pen & bulb brand identity", type: "Logos", imageUrl: "/images/portfolio/iconiq-pen-bulb-brand.jpg", sort: 12 },
  { title: "Iconiq pen & bulb brand identity (alt)", type: "Logos", imageUrl: "/images/portfolio/iconiq-pen-bulb-brand-alt.jpg", sort: 13 },
  { title: "December Don Reach Again? flier", type: "Posters", imageUrl: "/images/portfolio/december-don-reach-again.jpg", sort: 14 },
  { title: "Brand identity services flier", type: "Posters", imageUrl: "/images/portfolio/brand-identity-services.jpg", sort: 15 },
  { title: "Aanuoluwapo congratulations card", type: "Posters", imageUrl: "/images/portfolio/aanuoluwapo-congratulations.jpg", sort: 16 },
  { title: "iPhone 17 Pro product poster", type: "Posters", imageUrl: "/images/portfolio/iphone-17-pro-poster.jpg", sort: 17 },
  { title: "iPhone 17 series product poster", type: "Posters", imageUrl: "/images/portfolio/iphone-17-series-poster.jpg", sort: 18 },
  { title: "EA Sports FC 26 cover concept", type: "Posters", imageUrl: "/images/portfolio/ea-fc-26-cover-concept.jpg", sort: 19 },
  { title: "Graduation card — Omotoso W. O.", type: "Posters", imageUrl: "/images/portfolio/graduation-omotoso.jpg", sort: 20 },
];

let added = 0;
let skipped = 0;
for (const item of items) {
  const existing = await prisma.portfolioItem.findFirst({ where: { title: item.title } });
  if (existing) {
    skipped++;
    continue;
  }
  await prisma.portfolioItem.create({ data: item });
  added++;
  console.log("created:", item.title);
}
console.log(`added=${added} skipped=${skipped}`);

const total = await prisma.portfolioItem.count();
console.log("total portfolio items:", total);
await prisma.$disconnect();
