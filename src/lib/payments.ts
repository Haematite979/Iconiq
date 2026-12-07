import { db } from "@/lib/db";

/**
 * Mark an order paid and grant the enrollment. Idempotent: safe to call
 * twice (webhook + client callback) for the same order.
 */
export async function grantEnrollment(orderId: string): Promise<{ granted: boolean }> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { granted: false };

  if (order.status !== "paid") {
    await db.order.update({ where: { id: order.id }, data: { status: "paid" } });
  }

  await db.enrollment.upsert({
    where: { userId_courseId: { userId: order.userId, courseId: order.courseId } },
    create: { userId: order.userId, courseId: order.courseId },
    update: {},
  });

  return { granted: true };
}

/** Build an absolute callback URL from proxy headers (works behind gateways). */
export function absoluteUrlFromRequest(req: Request, path: string): string {
  const proto =
    req.headers.get("x-forwarded-proto") ??
    (req.url.startsWith("https") ? "https" : "http");
  const host = req.headers.get("host") ?? new URL(req.url).host;
  return `${proto}://${host}${path}`;
}

export const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || "";
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
export const PAYSTACK_WEBHOOK_SECRET = process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY || "";
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
