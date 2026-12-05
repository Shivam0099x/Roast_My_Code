"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Clipboard, Code2, Flame, RotateCcw, Sparkles, Square, Terminal, Volume2, Share2, Trophy } from "lucide-react";
import type { Language, RoastResult, Severity } from "@/types";
import ScoreCard from "@/components/ScoreCard";
import FindingCard from "@/components/FindingCard";
import HighlightedCode from "@/components/HighlightedCode";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className="subtle-btn"
      onClick={copy}
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
    >
      {copied ? <Check size={13} color="#52c991" /> : <Clipboard size={13} />} {copied ? "Copied" : `Copy ${label}`}
    </motion.button>
  );
}

function toBulletPoints(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[•\-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

const filters: { label: string; value: Severity | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Critical", value: "critical" },
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
];

export default function RoastResults({ result, language, onAgain, onJumpToLine }: { result: RoastResult; language: Language; onAgain: () => void; onJumpToLine: (line: number) => void }) {
  const roastPoints = toBulletPoints(result.roast);
  const summaryPoints = toBulletPoints(result.summary);
  const [speaking, setSpeaking] = useState(false);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [shareUrl, setShareUrl] = useState(() => result.leaderboardStatus === "posted" && result.reviewId && typeof window !== "undefined" ? `${window.location.origin}/roast/${result.reviewId}` : "");
  const [posted, setPosted] = useState(result.leaderboardStatus === "posted");
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState("");
  const visibleFindings = filter === "all" ? result.findings : result.findings.filter((finding) => finding.severity === filter);

  async function publish(leaderboard: boolean) {
    if (!result.reviewId || sharing) return;
    setSharing(true);
    setShareError("");
    try {
      const response = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reviewId: result.reviewId, leaderboard }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not publish this roast.");
      setShareUrl(`${window.location.origin}/roast/${data.id}`);
      setPosted(Boolean(data.leaderboard));
    } catch (error) { setShareError(error instanceof Error ? error.message : "Could not publish this roast."); }
    finally { setSharing(false); }
  }

  async function unpublish() {
    if (!result.reviewId || sharing) return;
    setSharing(true);
    setShareError("");
    try {
      const response = await fetch("/api/publish", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reviewId: result.reviewId }) });
      if (!response.ok) throw new Error("Could not remove this public roast.");
      setShareUrl("");
      setPosted(false);
    } catch (error) { setShareError(error instanceof Error ? error.message : "Could not remove this public roast."); }
    finally { setSharing(false); }
  }

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [result]);

  function toggleVoiceRoast() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    synth.cancel();
    const text = roastPoints.join(". ");
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const desiVoice =
      voices.find((v) => v.lang.toLowerCase() === "en-in") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
      voices[0];
    if (desiVoice) utterance.voice = desiVoice;
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    synth.speak(utterance);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="results"
      id="results"
    >
      <div className="section-heading">
        <h2>The verdict is in.</h2>
        <span>
          ANALYSIS COMPLETE <span style={{ color: "#52c991" }}>●</span>
        </span>
      </div>

      <div className="result-grid">
        <ScoreCard score={result.score} verdict={result.verdict} />
        <motion.div
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="editor-card analysis-card"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="panel-label !mb-0">
              <Flame size={12} style={{ verticalAlign: "-2px" }} /> The roast
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={toggleVoiceRoast}
              className="subtle-btn"
              title="Listen to the Hinglish roast"
            >
              {speaking ? (
                <>
                  <Square size={11} className="text-[#ff756c] fill-[#ff756c]" /> Stop
                </>
              ) : (
                <>
                  <Volume2 size={13} className="text-[#ff825a]" /> Sunao Bhai
                </>
              )}
            </motion.button>
          </div>
          <ul className="m-0 p-0 list-none grid gap-2.5">
            {roastPoints.map((point, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.15 + i * 0.05 }}
                className="flex items-start gap-2.5 text-[15px] leading-snug font-medium text-[#f6e6dc]"
                style={{ fontFamily: "var(--display)" }}
              >
                <span className="text-[#ff734b] mt-0.5 shrink-0">•</span>
                <span>{point}</span>
              </motion.li>
            ))}
          </ul>

          <div style={{ height: 1, background: "#29282c", margin: "16px 0 13px" }} />

          <div className="panel-label">Senior engineer&apos;s notes</div>
          <ul className="m-0 p-0 list-none grid gap-2">
            {summaryPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#c0bec3]">
                <span className="text-[#ff825a] shrink-0">›</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45 }}
        className="result-panel"
      >
        <div className="panel-heading">
          <h3>
            <Terminal size={16} color="#ff825a" /> The findings
          </h3>
          <span className="count-badge">
            {result.findings.length} {result.findings.length === 1 ? "finding" : "findings"}
          </span>
        </div>
        {result.findings.length > 0 && (
          <div className="severity-filters" role="group" aria-label="Filter findings by severity">
            {filters.map(({ label, value }) => (
              <button key={value} className={`filter-pill ${filter === value ? "active" : ""}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {label}<span>{value === "all" ? result.findings.length : result.findings.filter((finding) => finding.severity === value).length}</span>
              </button>
            ))}
          </div>
        )}
        {result.findings.length ? (
          <div className="finding-list">
            {visibleFindings.length ? visibleFindings.map((f, i) => (
              <FindingCard key={`${f.title}-${i}`} finding={f} index={i} onJumpToLine={onJumpToLine} />
            )) : <div className="empty-findings">No {filter} findings in this review.</div>}
          </div>
        ) : (
          <div className="empty-findings">No concrete issues found. The code escaped this time. Don’t get cocky.</div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45 }}
        className="result-panel"
      >
        <div className="panel-heading">
          <h3>
            <Code2 size={16} color="#ff825a" /> The glow-up
          </h3>
          <div className="code-toolbar">
            <span className="code-language">IMPROVED VERSION</span>
            <CopyButton value={result.improvedCode} label="code" />
          </div>
        </div>
        <pre className="improved-code" data-lenis-prevent>
          <HighlightedCode code={result.improvedCode || "No changes suggested."} language={language} />
        </pre>
        {result.improvements.length > 0 && (
          <ul className="improvements">
            {result.improvements.map((item, i) => (
              <li key={i}>
                <Sparkles size={13} />
                {item}
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      <div className="result-actions">
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="subtle-btn" onClick={onAgain}>
          <RotateCcw size={13} /> Roast again
        </motion.button>
      </div>
      {(result.reviewId || result.leaderboardStatus === "unavailable") && <div className="share-panel">
        <div><strong>Share the damage</strong><p>Publishing makes your score, roast, and findings public. The full source file is not posted, but AI feedback may quote code snippets.</p></div>
        <div className="share-actions">
          {!shareUrl && <button onClick={() => void publish(false)} disabled={sharing}><Share2 size={15} /> Create shareable roast card</button>}
          {!posted && <button onClick={() => void publish(true)} disabled={sharing}><Trophy size={15} /> Join Hall of Shame</button>}
          {posted && <span className="posted-badge">On the leaderboard ✓</span>}
        </div>
        {result.leaderboardStatus === "unavailable" && !posted && <p className="import-error" role="alert">This roast was not added to the leaderboard. Check the storage and anonymous identity settings, then try posting again.</p>}
        {shareUrl && <div className="share-preview"><img src={`${shareUrl}/opengraph-image`} alt="Your shareable roast card" /><div className="share-actions"><CopyButton value={shareUrl} label="link" /><a href={`${shareUrl}/opengraph-image`} download="roast-card.png">Download card</a><a href={shareUrl} target="_blank" rel="noopener noreferrer">Open public roast</a><a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">Share on X</a><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">Share on LinkedIn</a><button onClick={() => void unpublish()} disabled={sharing}>Remove public roast</button></div></div>}
        {shareError && <p className="import-error" role="alert">{shareError}</p>}
      </div>}
    </motion.section>
  );
}
