/** iconiq brand mark: solid square glyph with an abstract lowercase "i". */
export function LogoMark({
  size = 48,
  invert = false,
  className,
}: {
  size?: number;
  invert?: boolean;
  className?: string;
}) {
  const bg = invert ? "#ffffff" : "#03045e";
  const fg = invert ? "#03045e" : "#ffffff";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: "block" }}
    >
      <rect width="48" height="48" rx="10" fill={bg} />
      {/* dot of the i */}
      <rect x="20" y="11" width="8" height="8" rx="3" fill={fg} />
      {/* stem of the i */}
      <rect x="20" y="24" width="8" height="14" rx="3" fill={fg} />
    </svg>
  );
}

/** Full logo: mark + wordmark. */
export function Logo({ invert = false }: { invert?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={40} invert={invert} />
      <span
        className="font-display text-[26px] font-bold leading-none tracking-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        iconiq<span aria-hidden="true">.</span>
      </span>
    </span>
  );
}
