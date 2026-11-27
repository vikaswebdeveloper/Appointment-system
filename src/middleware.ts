import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

const pageAuth = withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    if (req.nextUrl.pathname.startsWith("/dashboard") && role !== "OWNER") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    pages: { signIn: "/login" },
    secret: process.env.NEXTAUTH_SECRET,
    // A token without an id was revoked (password changed / user removed).
    callbacks: { authorized: ({ token }) => Boolean(token?.id) },
  },
);

/** Routes that legitimately receive cross-site POSTs (they have their own verification). */
const CROSS_SITE_ALLOWED = ["/api/payments/webhook", "/api/auth/"];

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    if (!CROSS_SITE_ALLOWED.some((p) => pathname.startsWith(p)) && !isSameOriginRequest(req.method, req.headers, req.url)) {
      return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
    }
    return NextResponse.next();
  }
  return pageAuth(req as NextRequestWithAuth, event);
}

export const config = { matcher: ["/dashboard/:path*", "/account/:path*", "/api/:path*"] };
