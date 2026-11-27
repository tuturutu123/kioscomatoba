import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kiosco Matoba 24HS · Villa María",
    short_name: "Matoba 24HS",
    description:
      "Delivery y retiro de bebidas, snacks, cigarrillos y combos en Villa María.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0b0a14",
    theme_color: "#a855f7",
    lang: "es-AR",
    icons: [
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
