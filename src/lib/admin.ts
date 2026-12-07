import { getSessionUser } from "@/lib/auth";
import type { User } from "@prisma/client";

/** Returns the admin user, or null. Use in every /api/admin route. */
export async function assertAdmin(): Promise<User | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export function str(v: unknown, max = 4000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function optionalStr(v: unknown, max = 4000): string | null {
  const s = str(v, max);
  return s === "" ? null : s;
}

export function intOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v));
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export function bool(v: unknown): boolean {
  return v === true || v === "true" || v === 1 || v === "1";
}
