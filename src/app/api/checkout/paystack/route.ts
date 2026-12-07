import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { absoluteUrlFromRequest } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Paystack checkout: create a pending order, then initialize a Paystack
 * transaction (amount in kobo) and return the authorization_url.
 * Only enabled when PAYSTACK_SECRET_KEY is set.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return NextResponse.json({ error: "Paystack is not configured." }, { status: 501 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim().slice(0, 120) : "";

    const course = await db.course.findUnique({ where: { slug } });
    if (!course || !course.published) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const { randomBytes } = await import("node:crypto");
    const ref = `IQ-PS-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    const order = await db.order.create({
      data: {
        userId: user.id,
        courseId: course.id,
        amountNgn: course.priceNgn,
        provider: "paystack",
        status: "pending",
        ref,
      },
    });

    const origin = absoluteUrlFromRequest(req, "");
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: course.priceNgn * 100, // kobo
        reference: ref,
        currency: "NGN",
        callback_url: `${origin}/courses/${course.slug}/learn?paid=1`,
        metadata: { orderId: order.id, courseSlug: course.slug },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: boolean;
      data?: { authorization_url?: string };
      message?: string;
    };

    if (!res.ok || !data.status || !data.data?.authorization_url) {
      console.error("[api/checkout/paystack] init failed:", data.message);
      return NextResponse.json(
        { error: "Could not start the Paystack payment. Please try the demo gateway." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, authorizationUrl: data.data.authorization_url });
  } catch (e) {
    console.error("[api/checkout/paystack] failed:", e);
    return NextResponse.json({ error: "Payment could not be started." }, { status: 500 });
  }
}
