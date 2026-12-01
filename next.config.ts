import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

/** El host público de R2 se resuelve al compilar (Railway/Dokploy inyectan env en el build). */
function r2RemotePatterns(): { protocol: "https"; hostname: string }[] {
  const patterns: { protocol: "https"; hostname: string }[] = [
    { protocol: "https", hostname: "**.r2.dev" },
  ];
  const publicUrl = process.env.R2_PUBLIC_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      if (url.protocol === "https:") {
        patterns.unshift({ protocol: "https", hostname: url.hostname });
      }
    } catch {
      // Se ignora una URL inválida; el patrón *.r2.dev sigue cubriendo R2.
    }
  }
  return patterns;
}

const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    // La cámara solo se usa desde /admin/productos (lector de códigos de barras).
    value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  // HSTS solo tiene sentido sobre HTTPS.
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...r2RemotePatterns(),
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
