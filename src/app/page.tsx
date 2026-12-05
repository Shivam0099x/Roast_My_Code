"use client";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, ShieldCheck } from "lucide-react";
import CodeEditor, { MAX_CODE_CHARS } from "@/components/CodeEditor";
import RoastControls from "@/components/RoastControls";
import RoastResults from "@/components/RoastResults";
import GithubImport from "@/components/GithubImport";
import Link from "next/link";
import type { Intensity, Language, Persona, RoastResult } from "@/types";

const loadingMessages = [
  "Bhai yeh kya likh diya… aankhein dhoni padengi 💀",
  "Senior dev ne dekh liya toh job se nikaal dega…",
  "Production server ro raha hai kone mein…",
  "Chai pee le, tera roast garam ho raha hai ☕🔥",
];

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<Language>("JavaScript");
  const [intensity, setIntensity] = useState<Intensity>("savage");
  const [persona, setPersona] = useState<Persona>("tech_lead");
  const [postToLeaderboard, setPostToLeaderboard] = useState(true);
  const [result, setResult] = useState<RoastResult | null>(null);
  const [resultLanguage, setResultLanguage] = useState<Language>("JavaScript");
  const [targetLine, setTargetLine] = useState<{ line: number; request: number } | null>(null);
  const revisionRef = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [messageIndex, setMessageIndex] = useState(0);
  const [username, setUsername] = useState("");
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1400);
    fetch("/api/visitor").then((response) => response.ok ? response.json() : null).then((data) => { if (data?.username) setUsername(data.username); }).catch(() => {});
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (showSplash) {
      lenis.stop();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      lenis.start();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showSplash]);

  async function submit() {
    if (!code.trim()) {
      setError("Paste some code first. Our psychic debugger is on lunch break.");
      return;
    }
    if (code.length > MAX_CODE_CHARS) {
      setError(`Keep the code under ${MAX_CODE_CHARS.toLocaleString()} characters so we can give it a proper review.`);
      return;
    }

    setError("");
    setLoading(true);
    setResult(null);
    setMessageIndex(0);
    const submittedRevision = revisionRef.current;
    const submittedLanguage = language;

    const timer = window.setInterval(
      () => setMessageIndex((i) => (i + 1) % loadingMessages.length),
      2400
    );

    try {
      const response = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, intensity, persona, postToLeaderboard }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "The roast failed. Please try again.");
      }
      if (submittedRevision !== revisionRef.current) return;
      setResultLanguage(submittedLanguage);
      setResult(data as RoastResult);
      window.setTimeout(() => {
        const el = document.getElementById("results");
        if (el && lenisRef.current) {
          lenisRef.current.scrollTo(el, { offset: -88 });
        } else {
          el?.scrollIntoView({ block: "start" });
        }
      }, 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      window.clearInterval(timer);
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setError("");
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0 });
    }
  }

  function updateCode(nextCode: string) {
    revisionRef.current += 1;
    setCode(nextCode);
    setResult(null);
  }

  function updateLanguage(nextLanguage: Language) {
    revisionRef.current += 1;
    setLanguage(nextLanguage);
    setResult(null);
  }

  function importCode(nextCode: string, nextLanguage: Language) {
    revisionRef.current += 1;
    setCode(nextCode);
    setLanguage(nextLanguage);
    setResult(null);
    setError("");
  }

  return (
    <div className="app-bg">
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4, ease: "easeOut" } }}
            className="fixed inset-0 z-50 bg-[#070709] flex flex-col items-center justify-center gap-4 px-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="brand-mark !h-14 !w-14 !rounded-2xl"
            >
              <Flame size={28} fill="white" color="white" />
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.35 }}
              className="text-base sm:text-lg font-medium text-[#f4f3f1]"
              style={{ fontFamily: "var(--display)" }}
            >
              Aaja bhai, tera code bhi dekh lete hain… 🔥
            </motion.p>
            <span className="text-xs font-mono text-[#ff825a]">
              LOADING EMOTIONAL DAMAGE IN HINGLISH
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="topbar"
      >
        <Link href="/" className="brand">
          <span className="brand-mark">
            <Flame size={18} fill="white" color="white" />
          </span>{" "}
          roast my code
        </Link>
        <nav className="top-nav" aria-label="Main navigation"><Link href="/leaderboard">🏆 Leaderboard</Link>{username && <span className="visitor-name">{username}</span>}</nav>
      </motion.header>

      <main className="container">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="hero"
        >
          <div className="eyebrow">
            <Flame size={12} fill="currentColor" /> YOUR CODE REVIEW, WITH EXTRA HEAT
          </div>
          <h1>
            Your code deserves better.
            <br />
            <span>We won’t be nice about it.</span>
          </h1>
          <p>
            Paste your code. Get roasted. <b>Become a better developer.</b>
          </p>
        </motion.section>

        <GithubImport onImport={importCode} />
        <CodeEditor code={code} onChange={updateCode} language={language} onLanguageChange={updateLanguage} targetLine={targetLine} />

        <RoastControls
          intensity={intensity}
          onChange={setIntensity}
          persona={persona}
          onPersonaChange={setPersona}
          onSubmit={submit}
          loading={loading}
          disabled={!code.trim()}
          postToLeaderboard={postToLeaderboard}
          onPostToLeaderboardChange={setPostToLeaderboard}
        />

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="loading"
            >
              <span className="spinner" />
              {loadingMessages[messageIndex]}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="error-box"
              role="alert"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {result && <RoastResults result={result} language={resultLanguage} onAgain={reset} onJumpToLine={(line) => setTargetLine((previous) => ({ line, request: (previous?.request ?? 0) + 1 }))} />}

        <footer className="footer">
          <ShieldCheck size={12} style={{ verticalAlign: "-2px" }} /> Your source code is analyzed, never executed.
          Built with <span>♥</span> and a little sarcasm.
        </footer>
      </main>
    </div>
  );
}
