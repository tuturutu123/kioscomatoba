import { ImageResponse } from "next/og";

export const alt = "Kiosco Matoba 24HS · Villa María";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "linear-gradient(135deg, #0b0a14 0%, #2a1040 55%, #0b0a14 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            width: 96,
            height: 96,
            borderRadius: 24,
            background: "#a855f7",
            color: "#0b0a14",
            fontSize: 58,
            fontWeight: 900,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          M
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 72, fontWeight: 900 }}>
          Kiosco Matoba 24HS
        </div>
        <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: "#facc15" }}>
          Delivery y retiro en Villa María
        </div>
        <div style={{ display: "flex", marginTop: 8, fontSize: 24, color: "#d8b4fe" }}>
          Bv. Sarmiento 1898 · Abierto las 24 horas
        </div>
      </div>
    ),
    size,
  );
}
