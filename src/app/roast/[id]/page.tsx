import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flame, Trophy } from "lucide-react";
import { getPublicReview } from "@/lib/reviews";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  try { return await getPublicReview(id); } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const review = await load(id);
  if (!review) return { title: "Roast not found" };
  const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  const url = `${base}/roast/${id}`;
  return { title: `${review.username} scored ${review.score}/100 | Roast My Code`, description: review.verdict,
    openGraph: { title: `${review.username} scored ${review.score}/100`, description: review.verdict, url, images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [`${url}/opengraph-image`] } };
}

export default async function PublicRoast({ params }: Props) {
  const { id } = await params;
  const review = await load(id);
  if (!review) notFound();
  const bullets = review.roast.split(/\r?\n/).map((line) => line.replace(/^\s*[•*-]\s*/, "").trim()).filter(Boolean);
  return <div className="app-bg public-roast-page">
    <header className="topbar"><Link href="/" className="brand"><span className="brand-mark"><Flame size={18} fill="white" color="white" /></span> roast my code</Link><nav className="top-nav"><Link href="/leaderboard">🏆 Leaderboard</Link></nav></header>
    <main className="container">
      <div className="eyebrow"><Flame size={13} /> PUBLIC ROAST</div>
      <h1>{review.username} got <span>{review.score}/100</span></h1>
      <p className="public-verdict">{review.verdict}</p>
      <div className="public-roast-grid"><div className="public-score">{review.score}<small>/100</small><span>CODE QUALITY</span></div><div className="result-panel"><h2>The roast</h2><ul>{bullets.map((line, index) => <li key={index}>{line}</li>)}</ul></div></div>
      <div className="result-panel"><h2>The findings</h2>{review.findings.length ? review.findings.map((finding, index) => <article className="public-finding" key={index}><span className={`severity severity-${finding.severity}`}>{finding.severity}</span><strong>{finding.title}</strong><p>{finding.explanation}</p></article>) : <p>No concrete issues found.</p>}</div>
      <p className="leaderboard-note">The full source file is not included in this public roast; feedback may quote snippets.</p>
      <Link className="public-cta" href="/">Roast your own code</Link>{review.leaderboard && <Link className="public-cta secondary" href="/leaderboard"><Trophy size={15} /> View leaderboard</Link>}
    </main>
  </div>;
}
