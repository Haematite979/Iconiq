import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * The schema reads the datasource url from DATABASE_URL. When the variable is
 * unset (e.g. a Vercel build with no env vars yet), fall back to the local
 * file location so merely importing this module never throws at build time —
 * build-time callers (sitemap) already handle "no DB" gracefully.
 */
const fallbackUrl = "file:../db/custom.db";

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error", "warn"],
    datasources: {
      db: { url: process.env.DATABASE_URL || fallbackUrl },
    },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
