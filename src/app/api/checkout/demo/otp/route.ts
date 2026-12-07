import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { grantEnrollment } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Demo OTP code, clearly labeled as a demo in the UI. */
export const DEMO_OTP = "424242";

/**
 * Demo checkout step 2: verify the fixed demo OTP, mark the order paid and
 * grant enrollment (idempotent).
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { course: true },
    });
    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.status === "paid") {
      return NextResponse.json({ ok: true, redirect: `/courses/${order.course.slug}/learn` });
    }
    if (otp !== DEMO_OTP) {
      return NextResponse.json({ error: "That code is not right. Demo code: 424242" }, { status: 400 });
    }

    await grantEnrollment(order.id);

    return NextResponse.json({
      ok: true,
      redirect: `/courses/${order.course.slug}/learn`,
    });
  } catch (e) {
    console.error("[api/checkout/demo/otp] failed:", e);
    return NextResponse.json({ error: "Could not verify the code." }, { status: 500 });
  }
}
