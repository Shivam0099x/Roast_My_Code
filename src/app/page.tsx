"use client";
import { useEffect, useState } from "react";
import Lenis from "lenis";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, ShieldCheck } from "lucide-react";
import CodeEditor, { MAX_CODE_CHARS } from "@/components/CodeEditor";
import RoastControls from "@/components/RoastControls";
import RoastResults from "@/components/RoastResults";
import type { Intensity, Language, RoastResult } from "@/types";

const loadingMessages = [
  "Inspecting your crimes against clean code…",
  "Consulting senior developers…",
  "Preparing emotional damage…",
];

export default function Home() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<Language>("JavaScript");
  const [intensity, setIntensity] = useState<Intensity>("savage");
  const [result, setResult] = useState<RoastResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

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

    const timer = window.setInterval(
      () => setMessageIndex((i) => (i + 1) % loadingMessages.length),
      2400
    );

    try {
      const response = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, intensity }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "The roast failed. Please try again.");
      }
      setResult(data as RoastResult);
      window.setTimeout(
        () => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80
      );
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-bg">
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="topbar"
      >
        <div className="brand">
          <span className="brand-mark">
            <Flame size={18} fill="white" color="white" />
          </span>{" "}
          roast my code
        </div>
        <span className="top-pill">
          <i className="online-dot" /> GROQ POWERED
        </span>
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

        <CodeEditor code={code} onChange={setCode} language={language} onLanguageChange={setLanguage} />

        <RoastControls
          intensity={intensity}
          onChange={setIntensity}
          onSubmit={submit}
          loading={loading}
          disabled={!code.trim()}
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

        {result && <RoastResults result={result} onAgain={reset} />}

        <footer className="footer">
          <ShieldCheck size={12} style={{ verticalAlign: "-2px" }} /> Your source code is analyzed, never executed.
          Built with <span>♥</span> and a little sarcasm.
        </footer>
      </main>
    </div>
  );
}
