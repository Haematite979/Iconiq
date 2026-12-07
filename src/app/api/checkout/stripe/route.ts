import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { absoluteUrlFromRequest } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Stripe Checkout: create a pending order, then a Checkout Session and
 * return the hosted URL. Only enabled when STRIPE_SECRET_KEY is set.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const secret = process.env.STRIPE_SECRET_KEY;
    if (!secret) {
      return NextResponse.json({ error: "Stripe is not configured." }, { status: 501 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim().slice(0, 120) : "";

    const course = await db.course.findUnique({ where: { slug } });
    if (!course || !course.published) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const { randomBytes } = await import("node:crypto");
    const ref = `IQ-ST-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    const order = await db.order.create({
      data: {
        userId: user.id,
        courseId: course.id,
        amountNgn: course.priceNgn,
        provider: "stripe",
        status: "pending",
        ref,
      },
    });

    const origin = absoluteUrlFromRequest(req, "");
    const form = new URLSearchParams({
      mode: "payment",
      "payment_method_types[0]": "card",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "ngn",
      "line_items[0][price_data][unit_amount]": String(course.priceNgn * 100),
      "line_items[0][price_data][product_data][name]": course.title,
      customer_email: user.email,
      client_reference_id: ref,
      "metadata[orderId]": order.id,
      "metadata[courseSlug]": course.slug,
      success_url: `${origin}/courses/${course.slug}/learn?paid=1`,
      cancel_url: `${origin}/courses/${course.slug}/checkout?cancelled=1`,
    });

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
    if (!res.ok || !data.url) {
      console.error("[api/checkout/stripe] session failed:", data.error?.message);
      return NextResponse.json(
        { error: "Could not start the Stripe payment. Please try the demo gateway." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, url: data.url });
  } catch (e) {
    console.error("[api/checkout/stripe] failed:", e);
    return NextResponse.json({ error: "Payment could not be started." }, { status: 500 });
  }
}
