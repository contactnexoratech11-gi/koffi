import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

const dev = process.env.NODE_ENV !== "production";

function policy(scripts: string) {
  return [
    "default-src 'self'",
    `script-src 'self' ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://i.ytimg.com",
    "font-src 'self'",
    `connect-src 'self' https://plausible.io${dev ? " ws:" : ""}`,
    "frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://open.spotify.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Premier filtre seulement : la session et les droits sont vérifiés en base par requirePermission().
    if (pathname !== "/admin/login" && !request.cookies.has(SESSION_COOKIE)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    const nonce = btoa(crypto.randomUUID());
    const csp = policy(`'nonce-${nonce}' 'strict-dynamic'`);
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("Content-Security-Policy", csp);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("Content-Security-Policy", csp);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  const locale = pathname.split("/")[1];
  if (locale !== "fr" && locale !== "en") {
    const preferred =
      request.cookies.get("ko_locale")?.value === "en" ||
      (!request.cookies.has("ko_locale") && /^en\b/i.test(request.headers.get("accept-language") ?? ""))
        ? "en"
        : "fr";
    const url = request.nextUrl.clone();
    url.pathname = `/${preferred}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  // Pages publiques servies depuis le cache : un nonce par requête y est impossible.
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", policy("'unsafe-inline' https://plausible.io"));
  return response;
}

export const config = {
  matcher: ["/((?!_next/|media/|api/|.*\\.(?:ico|png|svg|jpg|webp|xml|txt|webmanifest)$).*)"],
};
