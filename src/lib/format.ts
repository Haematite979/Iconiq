/** Format naira: ₦15,000 (en-NG, whole naira only). */
export function ngn(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "From ₦8,000" or "Quote on request". */
export function priceLabel(service: {
  priceNgn: number | null;
  quoteOnRequest: boolean;
}): string {
  if (service.quoteOnRequest || service.priceNgn === null) return "Quote on request";
  return `From ${ngn(service.priceNgn)}`;
}

/** Format a date like "Fri, 12 Mar 2026" (or the raw string if unparseable). */
export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
