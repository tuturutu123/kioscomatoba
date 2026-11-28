import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { getResolvedTheme } from "@/lib/theme";
import { THEME_COLORS } from "@/lib/theme-keys";
import { getStoreConfig } from "@/lib/catalog";
import { SiteChrome } from "@/components/site-chrome";
import { CartProvider } from "@/components/cart-provider";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const title = "Kiosco Matoba 24HS | Villa María";
const description =
  "Kiosco 24hs en Bv. Sarmiento 1898, Villa María. Delivery y retiro de bebidas, snacks, cigarrillos y combos.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s · ${title}` },
  description,
  applicationName: "Kiosco Matoba 24HS",
  keywords: [
    "kiosco 24 horas Villa María",
    "delivery Villa María",
    "bebidas",
    "snacks",
    "combos",
    "Matoba",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: siteUrl,
    siteName: "Kiosco Matoba 24HS",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
};

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getResolvedTheme();
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: THEME_COLORS[theme],
    viewportFit: "cover",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerList = await headers();
  const nonce = headerList.get("x-nonce") ?? undefined;
  const [theme, store] = await Promise.all([
    getResolvedTheme(),
    getStoreConfig(),
  ]);

  return (
    <html lang="es-AR" data-theme={theme.theme} data-scroll-behavior="smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}
      >
        <ServiceWorker />
        <CartProvider>
          <SiteChrome
            nonce={nonce}
            bannerText={theme.bannerText}
            whatsappNumber={store?.whatsappNumber ?? null}
            storeAddress={store?.address ?? null}
            instagramUrl={store?.instagramUrl ?? null}
            commercialEmail={store?.commercialEmail ?? null}
            mapsUrl={store?.mapsUrl ?? null}
            googleReviewUrl={store?.googleReviewUrl ?? null}
            transferAvailable={Boolean(store?.transferAlias)}
          >
            {children}
          </SiteChrome>
        </CartProvider>
      </body>
    </html>
  );
}
