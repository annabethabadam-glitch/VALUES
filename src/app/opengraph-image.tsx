import { ImageResponse } from "next/og";
export const alt = "VALUES — A world of creative possibility";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function SocialImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: "64px 76px",
        color: "#f4f1ff",
        background: "linear-gradient(125deg, #122b40, #44318d)",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 37, letterSpacing: 10 }}>VALUES</span>
        <span style={{ fontSize: 20, color: "#a9ebe4" }}>
          Built around creativity.
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 79,
          lineHeight: 1.1,
          letterSpacing: -4,
        }}
      >
        <span>Good ideas.</span>
        <span>Great resources.</span>
        <span style={{ color: "#c9baff" }}>Your next creation.</span>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 22,
          color: "#e0dcf2",
          letterSpacing: 2,
        }}
      >
        DISCOVER. CREATE. EXCHANGE.
      </div>
    </div>,
    { ...size },
  );
}
