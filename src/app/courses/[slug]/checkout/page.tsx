import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { CheckoutClient } from "@/components/checkout-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enroll in an iconiq design course — secure card checkout.",
  robots: { index: false },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await db.course.findUnique({ where: { slug } });
  if (!course || !course.published) notFound();

  const user = await getSessionUser();

  // Requires auth: inline prompt to sign up (or log in), preserving the return path.
  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:py-24">
        <div className="card p-8 text-center sm:p-12">
          <p className="caption">Checkout</p>
          <h1 className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            Sign in to enroll
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed">
            You need an iconiq account to buy <span className="font-semibold">{course.title}</span>{" "}
            and keep your lesson progress. It takes about twenty seconds.
          </p>
          <div className="mt-8 flex flex-col gap-4">
            <Link href={`/signup?next=/courses/${slug}/checkout`} className="btn-primary w-full">
              Create an account
            </Link>
            <Link href={`/login?next=/courses/${slug}/checkout`} className="btn-secondary w-full">
              Log in instead
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (enrollment) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:py-24">
        <div className="card p-8 text-center sm:p-12">
          <p className="caption">Checkout</p>
          <h1 className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            You already own this course
          </h1>
          <p className="mt-4 text-[15px]">Jump back into {course.title} — your progress is saved.</p>
          <Link href={`/courses/${slug}/learn`} className="btn-primary mt-8 w-full">
            Continue learning
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-12 sm:py-16">
      <CheckoutClient
        slug={course.slug}
        courseTitle={course.title}
        priceNgn={course.priceNgn}
        signedIn
        providers={{
          demo: true,
          paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
          stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        }}
      />
    </div>
  );
}
