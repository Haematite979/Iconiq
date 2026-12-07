import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Luhn check for card numbers. */
function luhnValid(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function expiryValid(mmYY: string): boolean {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(mmYY.trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const endOfMonth = new Date(year, month, 1); // first day after the expiry month
  return endOfMonth > now;
}

/**
 * Demo checkout step 1: validate card server-side and create a pending order.
 * No card data is stored anywhere — only the order row.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim().slice(0, 120) : "";
    const cardName = typeof body.cardName === "string" ? body.cardName.trim().slice(0, 120) : "";
    const cardNumber = typeof body.cardNumber === "string" ? body.cardNumber : "";
    const expiry = typeof body.expiry === "string" ? body.expiry : "";
    const cvc = typeof body.cvc === "string" ? body.cvc.trim() : "";

    const course = await db.course.findUnique({ where: { slug } });
    if (!course || !course.published) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const errors: string[] = [];
    if (!cardName || cardName.length < 2) errors.push("Enter the cardholder name.");
    if (!luhnValid(cardNumber)) errors.push("That card number is not valid.");
    if (!expiryValid(expiry)) errors.push("Expiry must be MM/YY and in the future.");
    if (!/^\d{3,4}$/.test(cvc)) errors.push("CVC must be 3 or 4 digits.");
    if (errors.length > 0) {
      return NextResponse.json({ error: errors.join(" ") }, { status: 400 });
    }

    const already = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });
    if (already) {
      return NextResponse.json({ error: "You already own this course.", owned: true }, { status: 409 });
    }

    const { randomBytes } = await import("node:crypto");
    const ref = `IQ-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    const order = await db.order.create({
      data: {
        userId: user.id,
        courseId: course.id,
        amountNgn: course.priceNgn,
        provider: "demo",
        status: "pending",
        ref,
      },
    });

    return NextResponse.json({ ok: true, orderId: order.id, ref, amountNgn: course.priceNgn });
  } catch (e) {
    console.error("[api/checkout/demo] failed:", e);
    return NextResponse.json({ error: "Checkout failed. Please try again." }, { status: 500 });
  }
}
