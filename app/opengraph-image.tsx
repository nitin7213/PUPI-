import { ImageResponse } from "next/og";
import { site } from "@/site.config";

export const alt = "PUPI. Wear with confidence. Wear pupi.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FFF8F5",
          color: "#242024",
          padding: 72,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: 90,
            top: 95,
            width: 440,
            height: 440,
            borderRadius: 440,
            background: "#F3AFC8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ width: 150, height: 150, borderRadius: 150, background: "#FFF8F5" }} />
        </div>
        <div style={{ fontSize: 260, fontWeight: 800, letterSpacing: -12, lineHeight: 1 }}>{site.name}</div>
        <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2 }}>{site.tagline}</div>
      </div>
    ),
    size,
  );
}
