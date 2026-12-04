"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

export default function ScoreCard({ score, verdict }: { score: number; verdict: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const circumference = 2 * Math.PI * 54;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="score-box"
    >
      <div className="score-ring">
        <svg viewBox="0 0 120 120" aria-label={`Score ${score} out of 100`}>
          <defs>
            <linearGradient id="scoreGradient">
              <stop stopColor="#ffb15f" />
              <stop offset="1" stopColor="#ef493c" />
            </linearGradient>
          </defs>
          <circle className="score-track" cx="60" cy="60" r="54" />
          <circle
            className="score-progress"
            cx="60"
            cy="60"
            r="54"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - shown / 100)}
          />
        </svg>
        <div className="score-number">
          {shown}
          <small> /100</small>
        </div>
      </div>
      <div className="score-caption">Code quality</div>
      <div className="verdict">{verdict}</div>
    </motion.div>
  );
}
