"use client";
import { useMemo } from "react";
import { Code2, RotateCcw, Sparkles } from "lucide-react";
import type { Language } from "@/types";

type Props = { code: string; onChange: (code: string) => void; language: Language; onLanguageChange: (language: Language) => void };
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

export default function CodeEditor({ code, onChange, language, onLanguageChange }: Props) {
  const lines = useMemo(() => Math.max(12, code.split("\n").length), [code]);
  return <section className="editor-card">
    <div className="card-top"><div className="window-dots"><i/><i/><i/></div><div className="file-label"><Code2 size={13}/> your-code.{language === "Python" ? "py" : language === "Java" ? "java" : language === "TypeScript" ? "ts" : "js"}</div><div className="editor-tools"><button className="subtle-btn" onClick={() => onChange(example)}><Sparkles size={12}/> Example</button><button className="subtle-btn" onClick={() => onChange("")}><RotateCcw size={12}/> Clear</button></div></div>
    <div className="editor-wrap"><div className="line-numbers">{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</div><textarea className="code-input" value={code} onChange={e => onChange(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Paste your source code" placeholder={'// Paste your code here…\n// We promise to be only a little mean.'}/></div>
    <div className="editor-footer"><span className="language-tag"><Code2 size={12}/><select aria-label="Programming language" value={language} onChange={e => onLanguageChange(e.target.value as Language)} style={{background:"transparent",border:0,color:"inherit",outline:0,cursor:"pointer"}}>{languages.map(l=><option key={l} value={l} style={{background:"#151518"}}>{l}</option>)}</select></span><span>{code.length.toLocaleString()} / 16,000 chars</span></div>
  </section>;
}
