import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { grantEnrollment } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook: verify the x-stripe-signature header (HMAC-SHA256 over
 * "<timestamp>.<payload>" with the webhook secret), then grant enrollment on
 * checkout.session.completed (idempotent).
 */
export async function POST(req: Request) {
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "Not configured" }, { status: 501 });
    }

    const raw = await req.text();
    const sigHeader = req.headers.get("x-stripe-signature") ?? "";
    const parts = Object.fromEntries(
      sigHeader.split(",").map((kv) => kv.split("=") as [string, string])
    );
    const timestamp = parts.t;
    const provided = parts.v1;
    if (!timestamp || !provided) {
      return NextResponse.json({ error: "Invalid signature header" }, { status: 400 });
    }

    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${raw}`)
      .digest("hex");
    const a = Buffer.from(provided, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(raw) as {
      type?: string;
      data?: {
        object?: {
          client_reference_id?: string;
          metadata?: { orderId?: string };
          payment_status?: string;
        };
      };
    };

    if (event.type === "checkout.session.completed") {
      const obj = event.data?.object;
      const ref = obj?.client_reference_id ?? "";
      const orderId = obj?.metadata?.orderId ?? "";
      const order = await db.order.findFirst({
        where: { OR: [{ ref }, { id: orderId }] },
      });
      if (order && order.provider === "stripe") {
        await grantEnrollment(order.id);
        return NextResponse.json({ ok: true });
      }
    }

    return NextResponse.json({ ok: true, ignored: true });
  } catch (e) {
    console.error("[api/webhook/stripe] failed:", e);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
