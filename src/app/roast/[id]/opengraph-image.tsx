import { ImageResponse } from "next/og";
import { getPublicReview } from "@/lib/reviews";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const review = await getPublicReview(id);
  if (!review) return new Response("Roast not found", { status: 404 });
  const excerpt = review.roast.split(/\r?\n/).map((line) => line.replace(/^\s*[•*-]\s*/, "").trim()).find(Boolean) || review.verdict;
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 58, background: "#0b0a0c", color: "#f4f3f1", fontFamily: "sans-serif", border: "10px solid #f36b3d" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 700, color: "#ff8657" }}>🔥 ROAST MY CODE <span style={{ marginLeft: "auto", fontSize: 20, color: "#aaa9b1" }}>HALL OF SHAME</span></div>
    <div style={{ display: "flex", alignItems: "center", gap: 38 }}><div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 270, fontSize: 116, fontWeight: 800, color: "#ff7845" }}>{review.score}<span style={{ fontSize: 25, color: "#aaa9b1" }}>/100</span></div><div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1 }}><div style={{ fontSize: 34, fontWeight: 700 }}>{review.username}</div><div style={{ fontSize: 28, color: "#f5b294" }}>{review.verdict.slice(0, 90)}</div><div style={{ fontSize: 22, color: "#d2cbd0", lineHeight: 1.3 }}>{excerpt.slice(0, 170)}</div></div></div>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#888891" }}><span>Code quality, with extra heat.</span><span>roast-my-code</span></div>
  </div>, size);
}
