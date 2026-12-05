"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Trophy } from "lucide-react";

type Entry = { id: string; username: string; score: number; verdict: string; createdAt: string };

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");

  useEffect(() => {
    fetch("/api/visitor").then((response) => response.ok ? response.json() : null).then((data) => { if (data?.username) setUsername(data.username); }).catch(() => {});
    fetch("/api/leaderboard", { cache: "no-store" })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load the leaderboard."); return data; })
      .then((data) => setEntries(data.entries))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load the leaderboard."))
      .finally(() => setLoading(false));
  }, []);

  return <div className="app-bg leaderboard-page">
    <header className="topbar"><Link href="/" className="brand"><span className="brand-mark"><Flame size={18} fill="white" color="white" /></span> roast my code</Link><nav className="top-nav"><Link href="/">Roast code</Link>{username && <span className="visitor-name">{username}</span>}</nav></header>
    <main className="container">
      <section className="leaderboard-hero"><div className="eyebrow"><Trophy size={13} /> THE HALL OF SHAME</div><h1>The lowest scores<br /><span>take the crown.</span></h1><p>Anonymous roasts, ranked from lowest score up. Select a card to read the full roast.</p>{username && <div className="your-name">Your anonymous name: <strong>{username}</strong></div>}</section>
      {loading && <div className="loading"><span className="spinner" /> Loading the damage…</div>}
      {error && <div className="error-box" role="alert">{error}</div>}
      {!loading && !error && (entries.length ? <div className="leaderboard-list">{entries.map((entry, index) => <Link href={`/roast/${entry.id}`} className="leaderboard-card" key={entry.id}><span className="rank">#{index + 1}</span><span className="leaderboard-person"><strong>{entry.username}</strong><small>{entry.verdict}</small></span><span className="leaderboard-score">{entry.score}<small>/100</small></span></Link>)}</div> : <div className="empty-findings">Nobody has joined the Hall of Shame yet. Be the first brave soul.</div>)}
      <p className="leaderboard-note">Leaderboard posting is enabled by default before each roast and can be turned off. Full source files are not displayed; feedback may quote snippets.</p>
    </main>
  </div>;
}
