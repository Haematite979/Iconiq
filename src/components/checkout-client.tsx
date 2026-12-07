"use client";

import { useState } from "react";
import Link from "next/link";
import { ngn } from "@/lib/format";

export type CheckoutProps = {
  slug: string;
  courseTitle: string;
  priceNgn: number;
  providers: { demo: boolean; paystack: boolean; stripe: boolean };
  signedIn: boolean;
};

function formatCardNumber(v: string): string {
  const digits = v.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function formatExpiry(v: string): string {
  const digits = v.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Checkout: runtime provider selection + demo card/OTP flow (or hosted gateways). */
export function CheckoutClient({ slug, courseTitle, priceNgn, providers }: CheckoutProps) {
  const [provider, setProvider] = useState<"demo" | "paystack" | "stripe">("demo");
  const [step, setStep] = useState<"card" | "otp">("card");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  async function payCard(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (step === "card") {
        const res = await fetch("/api/checkout/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, cardName, cardNumber, expiry, cvc }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          orderId?: string;
          ref?: string;
          error?: string;
          owned?: boolean;
        };
        if (!res.ok || !data.ok) {
          if (data.owned) {
            setDone(`/courses/${slug}/learn`);
          } else {
            setError(data.error || "Card could not be validated.");
          }
          return;
        }
        setOrderId(data.orderId ?? null);
        setRef(data.ref ?? null);
        setStep("otp");
      } else {
        const res = await fetch("/api/checkout/demo/otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, otp }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          redirect?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          setError(data.error || "Could not verify the code.");
          return;
        }
        setDone(data.redirect ?? `/courses/${slug}/learn`);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function payHosted(kind: "paystack" | "stripe") {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/checkout/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        authorizationUrl?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Payment could not be started.");
        return;
      }
      window.location.assign(data.authorizationUrl ?? data.url ?? "");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center sm:p-12">
        <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" className="mx-auto">
          <rect x="1" y="1" width="54" height="54" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M16 29l9 9 16-19" fill="none" stroke="currentColor" strokeWidth="3.5" />
        </svg>
        <h2 className="h2 mt-6" style={{ fontFamily: "var(--font-display)" }}>
          You&apos;re enrolled!
        </h2>
        <p className="mt-3 text-[15px]">
          {courseTitle} is now in your account. Time to start lesson 01.
        </p>
        <Link href={done} className="btn-primary mt-8 w-full">
          Start learning
        </Link>
      </div>
    );
  }

  const providerOptions = [
    { id: "demo" as const, label: "Card (demo gateway)", enabled: providers.demo },
    { id: "paystack" as const, label: "Paystack", enabled: providers.paystack },
    { id: "stripe" as const, label: "Stripe (international)", enabled: providers.stripe },
  ].filter((p) => p.enabled);

  return (
    <div className="mx-auto max-w-lg">
      <div className="card p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-6">
          <div>
            <p className="caption">Checkout</p>
            <h1 className="h3 mt-2" style={{ fontFamily: "var(--font-display)" }}>
              {courseTitle}
            </h1>
          </div>
          <p className="shrink-0 text-[18px] font-bold">{ngn(priceNgn)}</p>
        </div>

        {/* Provider selection */}
        <fieldset className="mt-6">
          <legend className="label">Pay with</legend>
          <div className="flex flex-col gap-3">
            {providerOptions.map((p) => (
              <label
                key={p.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-black px-4 text-[15px] font-semibold ${
                  provider === p.id ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                <input
                  type="radio"
                  name="provider"
                  className="radio"
                  checked={provider === p.id}
                  onChange={() => setProvider(p.id)}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        {provider === "demo" && step === "card" && (
          <form onSubmit={payCard} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="cc-name" className="label">
                Cardholder name
              </label>
              <input
                id="cc-name"
                className="input"
                autoComplete="cc-name"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="cc-number" className="label">
                Card number
              </label>
              <input
                id="cc-number"
                className="input"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="4084 0000 0000 0000"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cc-expiry" className="label">
                  Expiry (MM/YY)
                </label>
                <input
                  id="cc-expiry"
                  className="input"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder="09/29"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  required
                />
              </div>
              <div>
                <label htmlFor="cc-cvc" className="label">
                  CVC
                </label>
                <input
                  id="cc-cvc"
                  className="input"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="123"
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? "Checking card…" : `Pay ${ngn(priceNgn)}`}
            </button>
            <p className="text-[13px] leading-relaxed">
              Demo gateway — no real charge. Use any Luhn-valid number (e.g. 4084 0840 8408 4081)
              with a future expiry.
            </p>
          </form>
        )}

        {provider === "demo" && step === "otp" && (
          <form onSubmit={payCard} className="mt-8 space-y-5" noValidate>
            <p className="text-[15px]">
              We sent a one-time code to your phone.{" "}
              <span className="font-semibold">This is a demo gateway — the code is 424242.</span>
            </p>
            {ref && <p className="caption text-[11px]">Ref {ref}</p>}
            <div>
              <label htmlFor="cc-otp" className="label">
                One-time code
              </label>
              <input
                id="cc-otp"
                className="input tracking-[0.4em]"
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? "Verifying…" : "Verify and pay"}
            </button>
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => {
                setStep("card");
                setError(null);
              }}
            >
              Back to card details
            </button>
          </form>
        )}

        {provider === "paystack" && (
          <div className="mt-8">
            {error && (
              <p role="alert" className="mb-4 rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
                {error}
              </p>
            )}
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => payHosted("paystack")}>
              {busy ? "Redirecting…" : `Continue to Paystack — ${ngn(priceNgn)}`}
            </button>
            <p className="mt-3 text-[13px]">You&apos;ll complete payment on Paystack&apos;s secure page.</p>
          </div>
        )}

        {provider === "stripe" && (
          <div className="mt-8">
            {error && (
              <p role="alert" className="mb-4 rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
                {error}
              </p>
            )}
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => payHosted("stripe")}>
              {busy ? "Redirecting…" : `Continue to Stripe — ${ngn(priceNgn)}`}
            </button>
            <p className="mt-3 text-[13px]">You&apos;ll complete payment on Stripe Checkout.</p>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-[13px]">
        Trouble paying? <Link href="/inquiry" className="link">Message me directly</Link> and I&apos;ll sort it out.
      </p>
    </div>
  );
}
