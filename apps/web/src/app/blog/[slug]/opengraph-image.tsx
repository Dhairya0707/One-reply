import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function ArticleImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let title = "OneReply writing notes";
  try {
    const file = await fs.readFile(path.join(process.cwd(), "content/blog", `${slug}.mdx`), "utf8");
    const frontmatter = matter(file).data;
    if (frontmatter.draft !== true) title = String(frontmatter.title || title);
  } catch { /* Use safe generic image title. */ }
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "radial-gradient(circle at 82% 25%, #30245a 0, #12111a 38%, #09090d 100%)", color: "white", fontFamily: "OneReplyMono" }}><div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, fontWeight: 700 }}><div style={{ width: 42, height: 42, borderRadius: 14, background: "#7857f6", display: "flex", alignItems: "center", justifyContent: "center" }}>↗</div>OneReply · Writing notes</div><div style={{ display: "flex", fontSize: 62, lineHeight: 1.08, fontWeight: 700, letterSpacing: -2 }}>{title}</div><div style={{ display: "flex", fontSize: 22, color: "#b4adc9" }}>A note from OneReply</div></div>, { ...size, fonts: [{ name: "OneReplyMono", data: await readFile(process.cwd() + "/src/app/fonts/jetbrains-mono-600.ttf"), weight: 700, style: "normal" }] });
}
