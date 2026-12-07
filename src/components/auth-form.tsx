"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

/** Shared email + password form for /login and /signup (posts to /api/auth/*). */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "signup" ? { name, email, password, next } : { email, password, next }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; redirect?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      // Full navigation so the new session cookie applies to server components.
      window.location.assign(data.redirect || "/account");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-8 sm:p-10">
        <h1 className="h2" style={{ fontFamily: "var(--font-display)" }}>
          {mode === "login" ? "Log in" : "Create your account"}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed">
          {mode === "login"
            ? "Welcome back. Your courses and inquiries are waiting."
            : "One account for course purchases and your learning progress."}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-6" noValidate>
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-name" className="label">
                Name
              </label>
              <input
                id="auth-name"
                className="input"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="label">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="input"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === "signup" ? 8 : undefined}
            />
            {mode === "signup" && (
              <p className="mt-2 text-[13px]">At least 8 characters.</p>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-[15px]">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
              Log in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
