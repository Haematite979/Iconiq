import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { grantEnrollment } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Paystack webhook: verify x-paystack-signature (HMAC-SHA512 of the raw body
 * with the secret key), then grant the enrollment idempotently on
 * charge.success.
 */
export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return NextResponse.json({ error: "Not configured" }, { status: 501 });
    }

    const raw = await req.text();
    const signature = req.headers.get("x-paystack-signature") ?? "";

    const expected = createHmac("sha512", secret).update(raw).digest("hex");
    const a = Buffer.from(signature, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(raw) as {
      event?: string;
      data?: { reference?: string; status?: string; metadata?: { orderId?: string } };
    };

    if (event.event === "charge.success") {
      const ref = event.data?.reference ?? "";
      const order = await db.order.findFirst({
        where: { OR: [{ ref }, { id: event.data?.metadata?.orderId ?? "" }] },
      });
      if (order && order.provider === "paystack") {
        await grantEnrollment(order.id);
        return NextResponse.json({ ok: true });
      }
    }

    return NextResponse.json({ ok: true, ignored: true });
  } catch (e) {
    console.error("[api/webhook/paystack] failed:", e);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
