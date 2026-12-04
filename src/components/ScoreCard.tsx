"use client";
import { useEffect, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from "framer-motion";

export default function ScoreCard({ score, verdict }: { score: number; verdict: string }) {
  const [shown, setShown] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const target = useMotionValue(0);
  const animatedScore = useSpring(target, { stiffness: 65, damping: 18, mass: 1 });
  const circumference = 2 * Math.PI * 54;
  const ringOffset = useTransform(animatedScore, (value) => circumference * (1 - value / 100));

  useEffect(() => {
    target.set(score);
    if (prefersReducedMotion) setShown(score);
  }, [score, target, prefersReducedMotion]);

  useMotionValueEvent(animatedScore, "change", (value) => {
    if (!prefersReducedMotion) setShown(Math.round(value));
  });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`score-box ${score < 30 && !prefersReducedMotion ? "score-shake" : ""}`}
    >
      {score >= 80 && !prefersReducedMotion && (
        <div className="score-embers" aria-hidden="true">
          {Array.from({ length: 10 }, (_, index) => <i key={index} style={{ left: `${8 + index * 9}%`, animationDelay: `-${index * 0.27}s`, "--ember-shift": `${(index - 5) * 3}px` } as React.CSSProperties} />)}
        </div>
      )}
      <div className="score-ring">
        <svg viewBox="0 0 120 120" aria-label={`Score ${score} out of 100`}>
          <defs>
            <linearGradient id="scoreGradient">
              <stop stopColor="#ffb15f" />
              <stop offset="1" stopColor="#ef493c" />
            </linearGradient>
          </defs>
          <circle className="score-track" cx="60" cy="60" r="54" />
          <motion.circle
            className="score-progress"
            cx="60"
            cy="60"
            r="54"
            strokeDasharray={circumference}
            style={{ strokeDashoffset: prefersReducedMotion ? circumference * (1 - score / 100) : ringOffset }}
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
