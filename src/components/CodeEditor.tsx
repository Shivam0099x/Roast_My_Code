"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, FileUp, Loader2, RotateCcw, Sparkles } from "lucide-react";
import type { Language } from "@/types";
import HighlightedCode from "@/components/HighlightedCode";

export const MAX_CODE_CHARS = 100_000;

type Props = {
  code: string;
  onChange: (code: string) => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
  targetLine?: { line: number; request: number } | null;
};

const languages: Language[] = ["JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "PHP", "Other"];

const extMap: Record<Language, string> = {
  JavaScript: "js",
  TypeScript: "ts",
  Python: "py",
  Java: "java",
  "C++": "cpp",
  Go: "go",
  PHP: "php",
  Other: "txt",
};

const EXAMPLE_MEME_LOADERS = [
  "Naya bakra code dhoondh rahe hain… 🐐",
  "StackOverflow se copy-paste ho raha hai… 📋",
  "Ekdum fresh bugs ready ho rahe hain… 🪲",
  "Senior dev ko bula rahe hain… ☕",
  "AI se example generate karwa rahe hain… 🤖",
  
];

export default function CodeEditor({ code, onChange, language, onLanguageChange, targetLine }: Props) {
  const lines = useMemo(() => Math.max(14, code.split("\n").length), [code]);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (lineNumbersRef.current && textareaRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
    if (highlightRef.current && textareaRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, [code]);

  useEffect(() => {
    if (!targetLine || !textareaRef.current) return;
    const textarea = textareaRef.current;
    const allLines = code.split("\n");
    const line = Math.min(Math.max(1, targetLine.line), allLines.length);
    const start = allLines.slice(0, line - 1).reduce((length, part) => length + part.length + 1, 0);
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(start, start + allLines[line - 1].length);
    const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight);
    textarea.scrollTop = Math.max(0, (line - 1) * lineHeight - textarea.clientHeight / 2);
    if (lineNumbersRef.current) lineNumbersRef.current.scrollTop = textarea.scrollTop;
    if (highlightRef.current) highlightRef.current.scrollTop = textarea.scrollTop;
    textarea.closest(".editor-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [targetLine]);
  const [isDragging, setIsDragging] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const usageRatio = Math.min(1, code.length / MAX_CODE_CHARS);
  const isNearLimit = code.length > MAX_CODE_CHARS * 0.85;
  const isOverLimit = code.length > MAX_CODE_CHARS;
  const isBusy = aiStatus !== null;

  function handleScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = e.currentTarget.scrollTop;
      highlightRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  }

  async function handleFile(file: File) {
    const text = await file.text();
    onChange(text.slice(0, MAX_CODE_CHARS));
  }

  async function generateExample() {
    if (isBusy) return;
    setAiError(null);
    let idx = 0;
    setAiStatus(EXAMPLE_MEME_LOADERS[0]);
    const memeTimer = window.setInterval(() => {
      idx = (idx + 1) % EXAMPLE_MEME_LOADERS.length;
      setAiStatus(EXAMPLE_MEME_LOADERS[idx]);
    }, 2200);
    try {
      const res = await fetch("/api/editor-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "example", language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate example.");
      if (typeof data.code === "string") onChange(data.code);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Failed to generate example.");
    } finally {
      window.clearInterval(memeTimer);
      setAiStatus(null);
    }
  }

  async function handleLanguageSelect(nextLanguage: Language) {
    if (nextLanguage === language) return;
    const prevLanguage = language;
    onLanguageChange(nextLanguage);

    if (!code.trim()) return;

    setAiError(null);
    setAiStatus(`Converting to ${nextLanguage}…`);
    try {
      const res = await fetch("/api/editor-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "convert",
          code,
          fromLanguage: prevLanguage,
          toLanguage: nextLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to convert to ${nextLanguage}.`);
      if (typeof data.code === "string") onChange(data.code);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : `Failed to convert to ${nextLanguage}.`);
    } finally {
      setAiStatus(null);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className={`editor-card transition-all duration-300 ${
        isDragging ? "ring-2 ring-[#ff6b35] shadow-[0_0_40px_rgba(255,107,53,0.2)]" : ""
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFile(file);
      }}
    >
      <div className="card-top">
        <div className="window-dots">
          <i />
          <i />
          <i />
        </div>
        <div className="file-label">
          <Code2 size={13} /> your-code.{extMap[language]}
        </div>
        <div className="editor-tools">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.cc,.c,.h,.go,.php,.txt,.rs,.rb,.cs"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="subtle-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            title="Upload a source file"
          >
            <FileUp size={12} /> Upload
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="subtle-btn"
            onClick={generateExample}
            disabled={isBusy}
            title="Generate a fresh AI example"
          >
            {aiStatus?.startsWith("Generating") ? (
              <Loader2 size={12} className="animate-spin text-[#ff825a]" />
            ) : (
              <Sparkles size={12} />
            )}
            Example
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="subtle-btn"
            onClick={() => {
              setAiError(null);
              onChange("");
            }}
            disabled={isBusy}
          >
            <RotateCcw size={12} /> Clear
          </motion.button>
        </div>
      </div>

      <div className="editor-wrap relative">
        <div ref={lineNumbersRef} className="line-numbers overflow-hidden">
          {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
        </div>
        <pre ref={highlightRef} className="code-highlight" aria-hidden="true"><HighlightedCode code={code + "\n"} language={language} /></pre>
        <textarea
          ref={textareaRef}
          className="code-input"
          wrap="off"
          data-lenis-prevent
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          disabled={isBusy}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Paste your source code"
          placeholder={"// Paste your code here or drag & drop a file…\n// Up to 100,000 characters supported. Click Example for a fresh snippet."}
        />
        <AnimatePresence>
          {isBusy && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#0b0b0e]/75 backdrop-blur-xs flex items-center justify-center pointer-events-none"
            >
              <span className="flex items-center gap-2 text-xs font-mono text-[#ff966e] border border-[#ff6b35]/35 bg-[#1a1210]/90 px-4 py-2 rounded-lg shadow-lg">
                <Loader2 size={14} className="animate-spin" /> {aiStatus}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        {isDragging && (
          <div className="absolute inset-0 bg-[#0d0d0f]/85 backdrop-blur-xs flex items-center justify-center pointer-events-none">
            <span className="text-sm font-mono text-[#ff966e] border border-[#ff6b35]/40 bg-[#ff6b35]/10 px-4 py-2 rounded-lg">
              Drop your file to roast it
            </span>
          </div>
        )}
      </div>

      {aiError && (
        <div className="px-4 py-2 text-xs text-[#ff9e96] bg-[#3a1716]/60 border-t border-[#793d3a]/50">
          {aiError}
        </div>
      )}

      <div className="editor-footer">
        <span className="language-tag">
          <Code2 size={12} />
          <select
            aria-label="Programming language"
            value={language}
            disabled={isBusy}
            onChange={(e) => void handleLanguageSelect(e.target.value as Language)}
            style={{ background: "transparent", border: 0, color: "inherit", outline: 0, cursor: "pointer" }}
          >
            {languages.map((l) => (
              <option key={l} value={l} style={{ background: "#151518" }}>
                {l}
              </option>
            ))}
          </select>
        </span>
        <div className="flex items-center gap-3">
          <div className="w-20 h-1.5 rounded-full bg-[#242428] overflow-hidden hidden sm:block">
            <div
              className="h-full transition-all duration-300 rounded-full"
              style={{
                width: `${usageRatio * 100}%`,
                background: isOverLimit ? "#f04438" : isNearLimit ? "#ffb15f" : "#ff6b35",
              }}
            />
          </div>
          <span className={isOverLimit ? "text-[#ff756c]" : isNearLimit ? "text-[#ffb15f]" : ""}>
            {code.length.toLocaleString()} / 100,000 chars
          </span>
        </div>
      </div>
    </motion.section>
  );
}
