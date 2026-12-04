"use client";
import { motion } from "framer-motion";
import type { Finding } from "@/types";

export default function FindingCard({ finding, index = 0, onJumpToLine }: { finding: Finding; index?: number; onJumpToLine?: (line: number) => void }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2, borderColor: "#3d3c44" }}
      className="finding transition-colors"
    >
      <div className="finding-head">
        <span className={`severity severity-${finding.severity}`}>{finding.severity}</span>
        <strong className="finding-title">{finding.title}</strong>
        <span className="finding-meta">{finding.category}</span>
        {finding.line && onJumpToLine && (
          <button className="line-jump" onClick={() => onJumpToLine(finding.line!)} aria-label={`Jump to editor line ${finding.line}`}>
            line {finding.line} ↗
          </button>
        )}
      </div>
      <p>{finding.explanation}</p>
      <p>
        <b>Try this:</b> {finding.suggestion}
      </p>
    </motion.article>
  );
}
