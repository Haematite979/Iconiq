"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Small shared client-side helper: POST JSON, report errors, refresh. */
export function useAdminApi() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Request failed. Please try again.");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { call, error, setError, busy };
}

export function AdminErrorBanner({ error, onClear }: { error: string | null; onClear?: () => void }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="mt-4 flex items-center justify-between gap-4 rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white"
    >
      {error}
      {onClear && (
        <button type="button" onClick={onClear} className="underline" aria-label="Dismiss error">
          Dismiss
        </button>
      )}
    </p>
  );
}

export const adminTh = "caption px-4 py-3 text-[11px] text-left";
export const adminTd = "px-4 py-3 align-middle";
