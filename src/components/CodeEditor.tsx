"use client";
import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Code2, FileUp, RotateCcw, Sparkles } from "lucide-react";
import type { Language } from "@/types";

export const MAX_CODE_CHARS = 100_000;

type Props = {
  code: string;
  onChange: (code: string) => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
};

const example = `function getUser(id) {
  var users = [{id: 1, name: "Ada"}];
  for (var i = 0; i <= users.length; i++) {
    if (users[i].id == id) {
      return users[i];
    }
  }
  return null;
}`;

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

export default function CodeEditor({ code, onChange, language, onLanguageChange }: Props) {
  const lines = useMemo(() => Math.max(14, code.split("\n").length), [code]);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const usageRatio = Math.min(1, code.length / MAX_CODE_CHARS);
  const isNearLimit = code.length > MAX_CODE_CHARS * 0.85;
  const isOverLimit = code.length > MAX_CODE_CHARS;

  function handleScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  }

  async function handleFile(file: File) {
    const text = await file.text();
    onChange(text.slice(0, MAX_CODE_CHARS));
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
            title="Upload a source file"
          >
            <FileUp size={12} /> Upload
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="subtle-btn"
            onClick={() => onChange(example)}
          >
            <Sparkles size={12} /> Example
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="subtle-btn"
            onClick={() => onChange("")}
          >
            <RotateCcw size={12} /> Clear
          </motion.button>
        </div>
      </div>

      <div className="editor-wrap relative">
        <div ref={lineNumbersRef} className="line-numbers overflow-hidden">
          {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
        </div>
        <textarea
          className="code-input"
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Paste your source code"
          placeholder={"// Paste your code here or drag & drop a file…\n// Up to 100,000 characters supported. We promise to be only a little mean."}
        />
        {isDragging && (
          <div className="absolute inset-0 bg-[#0d0d0f]/85 backdrop-blur-xs flex items-center justify-center pointer-events-none">
            <span className="text-sm font-mono text-[#ff966e] border border-[#ff6b35]/40 bg-[#ff6b35]/10 px-4 py-2 rounded-lg">
              Drop your file to roast it
            </span>
          </div>
        )}
      </div>

      <div className="editor-footer">
        <span className="language-tag">
          <Code2 size={12} />
          <select
            aria-label="Programming language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as Language)}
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
