import { ImageResponse } from "next/og";

export const alt = "Keystone Launch Lab: your idea, investor ready";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Link preview card for social posts and messages. */
export default function OpengraphImage() {
  const violet = "#a78bfa";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0b0b0e",
          backgroundImage:
            "radial-gradient(circle at 78% 18%, rgba(167,139,250,0.35), transparent 45%), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 48px 48px, 48px 48px",
          color: "#f4f4f6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600 }}>
          <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
            <path d="M6 7h20l-5 19H11L6 7Z" stroke="#f4f4f6" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M13 13h6" stroke={violet} strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span>Keystone</span>
          <span style={{ color: "#a1a1aa", fontWeight: 400 }}>Launch Lab</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: violet, textTransform: "uppercase" }}>Startup simulation</div>
          <div style={{ display: "flex", fontSize: 88, lineHeight: 1.02, fontWeight: 600, letterSpacing: -2 }}>Your Idea, Investor Ready.</div>
          <div style={{ display: "flex", fontSize: 30, color: "#a1a1aa", maxWidth: 920 }}>
            Research, score and pitch your startup, then meet the investors most likely to back it.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: "#a1a1aa" }}>
          <span style={{ display: "flex", border: "1px solid rgba(255,255,255,0.2)", padding: "10px 18px" }}>Founders</span>
          <span style={{ display: "flex", border: "1px solid rgba(255,255,255,0.2)", padding: "10px 18px" }}>Investors</span>
          <span style={{ display: "flex", background: violet, color: "#14101f", padding: "10px 18px" }}>Watch the demo</span>
        </div>
      </div>
    ),
    size,
  );
}
