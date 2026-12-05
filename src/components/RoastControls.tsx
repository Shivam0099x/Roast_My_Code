"use client";
import { motion } from "framer-motion";
import { Flame, ShieldCheck } from "lucide-react";
import type { Intensity, Persona } from "@/types";

const options: { value: Intensity; title: string; description: string }[] = [
  { value: "friendly", title: "Friendly", description: "Constructive & kind" },
  { value: "savage", title: "Savage", description: "Brutally honest" },
  { value: "nuclear", title: "Nuclear", description: "Zero mercy 🔥" },
];

const personas: { value: Persona; title: string; description: string }[] = [
  { value: "tech_lead", title: "Angry Tech Lead", description: "9 AM call pe aa" },
  { value: "mummy", title: "Mummy Mode", description: "Sharma ji ka beta" },
  { value: "founder", title: "10x Founder", description: "Scale kaise karega?" },
  { value: "baburao", title: "Baburao Style", description: "Utha le re baba" },
];

export default function RoastControls({
  intensity,
  onChange,
  persona,
  onPersonaChange,
  onSubmit,
  loading,
  disabled,
  postToLeaderboard,
  onPostToLeaderboardChange,
}: {
  intensity: Intensity;
  onChange: (v: Intensity) => void;
  persona: Persona;
  onPersonaChange: (v: Persona) => void;
  onSubmit: () => void;
  loading: boolean;
  disabled: boolean;
  postToLeaderboard: boolean;
  onPostToLeaderboardChange: (value: boolean) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="settings-row">
        <div>
          <span className="setting-label">Roast intensity</span>
          <div className="options">
            {options.map((o) => {
              const selected = intensity === o.value;
              return (
                <motion.button
                  key={o.value}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className={`option intensity-option relative ${selected ? "selected" : ""}`}
                  onClick={() => onChange(o.value)}
                  aria-pressed={selected}
                >
                  <strong>{o.title}</strong>
                  <small>{o.description}</small>
                </motion.button>
              );
            })}
          </div>
        </div>
        <div>
          <span className="setting-label">Your code is in safe hands</span>
          <div style={{ color: "#888790", fontSize: 11, lineHeight: 1.7, padding: "3px 1px" }}>
            We read your code. We roast the code.
            <br />
            We never run the code. <span style={{ color: "#52c991" }}>● Private by design</span>
          </div>
        </div>
      </div>

      <div className="mb-5">
        <span className="setting-label">Desi persona</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {personas.map((p) => {
            const selected = persona === p.value;
            return (
              <motion.button
                key={p.value}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className={`option intensity-option relative ${selected ? "selected" : ""}`}
                onClick={() => onPersonaChange(p.value)}
                aria-pressed={selected}
              >
                <strong>{p.title}</strong>
                <small>{p.description}</small>
              </motion.button>
            );
          })}
        </div>
      </div>

      <label className="leaderboard-opt-in">
        <input type="checkbox" checked={postToLeaderboard} onChange={(event) => onPostToLeaderboardChange(event.target.checked)} />
        <span><strong>Post this roast to the leaderboard</strong><small>Your anonymous name, score, roast, and findings will be public. Feedback may quote snippets of your code.</small></span>
      </label>

      <div className="controls-footer">
        <span className="privacy-note">
          <ShieldCheck size={14} color="#50c58e" /> No code execution. Just honest feedback.
        </span>
        <motion.button
          whileHover={!disabled && !loading ? { scale: 1.03, y: -2 } : undefined}
          whileTap={!disabled && !loading ? { scale: 0.97 } : undefined}
          className="roast-btn"
          disabled={disabled || loading}
          onClick={onSubmit}
        >
          {loading ? (
            <>
              <span className="spinner" /> ANALYZING…
            </>
          ) : (
            <>
              <Flame size={15} fill="currentColor" /> ROAST MY CODE
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
