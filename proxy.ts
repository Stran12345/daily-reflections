import { NextResponse, type NextRequest } from "next/server";
import { getSessionSecret, isValidSessionToken, SESSION_COOKIE } from "@/lib/auth/session";

// Every page needs a valid login cookie, except /login itself (and the daily keep-alive, which
// checks its own secret).
export function proxy(request: NextRequest) {
  const loggedIn = isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
  const onLoginPage = request.nextUrl.pathname === "/login";

  if (!loggedIn && !onLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (loggedIn && onLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next.js build files and the app icons/manifest, which the phone fetches without the
  // cookie, and the keep-alive that Vercel Cron calls.
  matcher: ["/((?!_next/static|_next/image|icon|apple-icon|manifest.webmanifest|api/keep-alive).*)"],
};
