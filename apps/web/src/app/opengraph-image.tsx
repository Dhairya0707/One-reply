import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
export const alt = "OneReply helps draft a reply beside an X post";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "radial-gradient(circle at 82% 25%, #30245a 0, #12111a 38%, #09090d 100%)", color: "white", fontFamily: "OneReplyMono" }}><div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, fontWeight: 700 }}><div style={{ width: 42, height: 42, borderRadius: 14, background: "#7857f6", display: "flex", alignItems: "center", justifyContent: "center" }}>↗</div>OneReply</div><div style={{ display: "flex", flexDirection: "column", gap: 22 }}><div style={{ display: "flex", flexDirection: "column", fontSize: 70, lineHeight: 1.08, fontWeight: 700, letterSpacing: -3 }}><div>Your thoughts.</div><div>Your voice.</div></div><div style={{ fontSize: 29, color: "#c4c0d2" }}>Better replies on X, drafted in a Chrome side panel.</div></div><div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 19, color: "#b4adc9" }}><div style={{ width: 42, height: 2, background: "#8b6cff" }} />You review. You hit send.</div></div>, { ...size, fonts: [{ name: "OneReplyMono", data: await readFile(process.cwd() + "/src/app/fonts/jetbrains-mono-600.ttf"), weight: 700, style: "normal" }] });
}
