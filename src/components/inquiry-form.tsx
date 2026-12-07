"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { whatsappLink, emailLink, inquiryMessage } from "@/lib/site";

export type InquiryService = { slug: string; name: string };

type FormState = {
  name: string;
  contact: string;
  brief: string;
  deadline: string;
  budget: string;
  preferredChannel: "whatsapp" | "email";
};

const EMPTY: FormState = {
  name: "",
  contact: "",
  brief: "",
  deadline: "",
  budget: "",
  preferredChannel: "whatsapp",
};

export function InquiryForm({
  services,
  initialTypes,
}: {
  services: InquiryService[];
  initialTypes: string[];
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [types, setTypes] = useState<string[]>(initialTypes.filter((t) => services.some((s) => s.slug === t)));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ types: string[]; form: FormState } | null>(null);

  const names = useMemo(() => {
    const map = new Map(services.map((s) => [s.slug, s.name]));
    return (slugs: string[]) => slugs.map((slug) => map.get(slug) ?? slug);
  }, [services]);

  function toggleType(slug: string) {
    setTypes((prev) => (prev.includes(slug) ? prev.filter((t) => t !== slug) : [...prev, slug]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.name.trim() || !form.contact.trim() || !form.brief.trim()) {
      setError("Please fill in your name, a contact, and a short brief.");
      return;
    }
    if (types.length === 0) {
      setError("Pick at least one design type.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, types }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      setDone({ types, form });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const typeNames = names(done.types).join(", ");
    const message = inquiryMessage({
      name: done.form.name,
      types: names(done.types),
      brief: done.form.brief,
      deadline: done.form.deadline,
      budget: done.form.budget,
      contact: done.form.contact,
    });
    const wa = whatsappLink(message);
    const mail = emailLink(`Design inquiry — ${typeNames}`, message);

    return (
      <div className="card mx-auto max-w-2xl p-8 text-center sm:p-12">
        <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" className="mx-auto">
          <rect x="1" y="1" width="54" height="54" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M16 29l9 9 16-19" fill="none" stroke="currentColor" strokeWidth="3.5" />
        </svg>
        <h2 className="h2 mt-6" style={{ fontFamily: "var(--font-display)" }}>
          Got it — I usually reply within a few hours.
        </h2>
        <p className="mt-4 text-[16px] leading-relaxed">
          Your request is saved. To get the fastest reply, send the same details straight to my
          WhatsApp or email — everything is prefilled for you.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary">
            Send on WhatsApp
          </a>
          <a href={mail} className="btn-secondary">
            Send by email
          </a>
        </div>
        <p className="caption mt-8">Design type{done.types.length > 1 ? "s" : ""}: {typeNames}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-4xl gap-10 lg:grid-cols-[1fr_1fr]" noValidate>
      <div className="space-y-6">
        <div>
          <label htmlFor="inq-name" className="label">
            Name
          </label>
          <input
            id="inq-name"
            className="input"
            autoComplete="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div>
          <label htmlFor="inq-contact" className="label">
            Phone or email
          </label>
          <input
            id="inq-contact"
            className="input"
            inputMode="text"
            placeholder="080… or you@mail.com"
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            required
          />
        </div>
        <div>
          <label htmlFor="inq-brief" className="label">
            Project brief
          </label>
          <textarea
            id="inq-brief"
            className="input min-h-32 py-3"
            placeholder="Tell me about the project — event, audience, what it should say…"
            value={form.brief}
            onChange={(e) => setForm({ ...form, brief: e.target.value })}
            required
          />
        </div>
        <div>
          <label htmlFor="inq-deadline" className="label">
            Deadline
          </label>
          <input
            id="inq-deadline"
            type="date"
            className="input"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="inq-budget" className="label">
            Budget (optional)
          </label>
          <input
            id="inq-budget"
            className="input"
            placeholder="e.g. ₦20,000 – ₦50,000"
            value={form.budget}
            onChange={(e) => setForm({ ...form, budget: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-6">
        <fieldset>
          <legend className="label">Design type{types.length > 1 ? "s" : ""}</legend>
          <div className="card p-4">
            <ul className="space-y-3">
              {services.map((s) => (
                <li key={s.slug}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-medium">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={types.includes(s.slug)}
                      onChange={() => toggleType(s.slug)}
                      aria-label={s.name}
                    />
                    {s.name}
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Preferred contact</legend>
          <div className="flex gap-4">
            <label className="chip flex-1 cursor-pointer justify-center" aria-label="Preferred contact: WhatsApp">
              <input
                type="radio"
                name="preferredChannel"
                className="radio"
                checked={form.preferredChannel === "whatsapp"}
                onChange={() => setForm({ ...form, preferredChannel: "whatsapp" })}
              />
              WhatsApp
            </label>
            <label className="chip flex-1 cursor-pointer justify-center" aria-label="Preferred contact: Email">
              <input
                type="radio"
                name="preferredChannel"
                className="radio"
                checked={form.preferredChannel === "email"}
                onChange={() => setForm({ ...form, preferredChannel: "email" })}
              />
              Email
            </label>
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Saving…" : "Save my request"}
        </button>
        <p className="text-[13px] leading-relaxed">
          Saving your request keeps it on my dashboard even if WhatsApp is down. You can also{" "}
          <Link href="/portfolio" className="link">
            browse recent work
          </Link>{" "}
          while you wait.
        </p>
      </div>
    </form>
  );
}
