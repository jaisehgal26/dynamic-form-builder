import { ImageResponse } from "next/og";
import { LogoMarkGraphic } from "@/components/brand/logo-mark-graphic";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // iOS paints see-through corners black.
          background: "#1d3fb5",
        }}
      >
        <LogoMarkGraphic />
      </div>
    ),
    { ...size },
  );
}
