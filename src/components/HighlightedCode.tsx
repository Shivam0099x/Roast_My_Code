"use client";
import { useMemo } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-go";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-markup-templating";
import "prismjs/components/prism-php";
import type { Language } from "@/types";

const grammarNames: Record<Language, string> = {
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  Java: "java",
  "C++": "cpp",
  Go: "go",
  PHP: "php",
  Other: "plain",
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

export default function HighlightedCode({ code, language }: { code: string; language: Language }) {
  const markup = useMemo(() => {
    const name = grammarNames[language];
    const grammar = Prism.languages[name];
    return grammar ? Prism.highlight(code, grammar, name) : escapeHtml(code);
  }, [code, language]);

  return <code className={`language-${grammarNames[language]}`} dangerouslySetInnerHTML={{ __html: markup }} />;
}
