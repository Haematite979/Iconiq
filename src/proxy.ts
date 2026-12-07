import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

/**
 * Edge proxy (formerly "middleware"): guard /admin, /account and
 * /courses/<slug>/learn routes. Only checks cookie presence (no DB access in
 * edge runtime) — pages do the full session + role + enrollment checks.
 */
const PROTECTED = [
  /^\/admin(\/|$)/,
  /^\/account(\/|$)/,
  /^\/courses\/[^/]+\/learn(\/|$)/,
];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = PROTECTED.some((re) => re.test(pathname));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) return NextResponse.next();

  const login = req.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export default proxy;

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/courses/:slug/learn",
    "/courses/:slug/learn/:lessonId",
  ],
};
