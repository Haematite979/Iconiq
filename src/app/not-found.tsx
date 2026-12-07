import Link from "next/link";

/** B/W 404 page — also shown to non-admins who hit /admin. */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <p
        className="font-display text-[96px] font-bold leading-none sm:text-[128px]"
        style={{ fontFamily: "var(--font-display)" }}
        aria-hidden="true"
      >
        404
      </p>
      <h1 className="h2 mt-4" style={{ fontFamily: "var(--font-display)" }}>
        This page could not be found
      </h1>
      <p className="mt-4 max-w-md text-[16px] leading-relaxed">
        The link may be old, or the page may be private. Try the services or courses instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link href="/" className="btn-primary">
          Go home
        </Link>
        <Link href="/services" className="btn-secondary">
          View services
        </Link>
        <Link href="/courses" className="btn-secondary">
          Browse courses
        </Link>
      </div>
    </div>
  );
}
