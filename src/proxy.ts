import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/session-token";

function r2ImgSource(): string | null {
  const publicUrl = process.env.R2_PUBLIC_URL;
  if (!publicUrl) return null;
  try {
    const url = new URL(publicUrl);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

function buildCsp(nonce: string) {
  const isDev = process.env.NODE_ENV === "development";
  const imageSources = [
    "'self'",
    "blob:",
    "data:",
    "https://*.r2.dev",
    ...(r2ImgSource() ? [r2ImgSource()!] : []),
    "https://*.supabase.co",
    "https://lh3.googleusercontent.com",
  ].join(" ");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // next/image emite `style="color:transparent"`; se permite SOLO ese hash.
    // `unsafe-hashes` es necesario para atributos style; NO usamos `unsafe-inline`.
    `style-src 'self' 'nonce-${nonce}' 'unsafe-hashes' 'sha256-zlqnbDt84zf1iSefLU/ImC54isoprH/MRiVZGskwexk='${isDev ? " 'unsafe-inline'" : ""}`,
    `img-src ${imageSources}`,
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin/");
  if (!isAdminPath && !isAdminApi) return response;

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  const isLoginPage = pathname === "/admin/login";

  if (!session && !isLoginPage) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401, headers: { "Content-Security-Policy": csp } },
      );
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (session && isLoginPage) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Subrecursos de usuarios solo para ADMIN (además de la verificación en el handler).
  const adminOnly =
    pathname.startsWith("/admin/usuarios") || pathname.startsWith("/api/admin/users");
  if (session && adminOnly && session.role !== "ADMIN") {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Permisos insuficientes" },
        { status: 403, headers: { "Content-Security-Policy": csp } },
      );
    }
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|api/health).*)",
  ],
};
