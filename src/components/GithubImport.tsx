"use client";
import { useState } from "react";
import { Github, Link2, Loader2 } from "lucide-react";
import type { Language } from "@/types";

type Imported = { title: string; kind: string; files: { path: string; language: Language }[]; selectedPath: string; code: string; language: Language };

export default function GithubImport({ onImport }: { onImport: (code: string, language: Language) => void }) {
  const [url, setUrl] = useState("");
  const [imported, setImported] = useState<Imported | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(selectedPath?: string) {
    if (!url.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/github", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: url.trim(), selectedPath }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not import that link.");
      setImported(data);
      onImport(data.code, data.language);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not import that link.");
    } finally { setBusy(false); }
  }

  return (
    <section className="github-import" aria-label="Import public GitHub code">
      <div className="import-heading"><Github size={16} /><div><strong>Roast a GitHub link</strong><span>Public file, Gist, repository, or pull request</span></div></div>
      <div className="import-row">
        <div className="import-input-wrap"><Link2 size={15} /><input type="url" value={url} onChange={(event) => { setUrl(event.target.value); setImported(null); }} onKeyDown={(event) => { if (event.key === "Enter") void load(); }} placeholder="https://github.com/owner/repo/pull/123" aria-label="Public GitHub URL" /></div>
        <button type="button" onClick={() => void load()} disabled={!url.trim() || busy}>{busy ? <Loader2 size={15} className="animate-spin" /> : <Github size={15} />} Import code</button>
      </div>
      {imported && <div className="import-success"><span>{imported.title} · loaded into the editor</span>{imported.files.length > 1 && <select aria-label="Choose a source file" value={imported.selectedPath} disabled={busy} onChange={(event) => void load(event.target.value)}>{imported.files.map((file) => <option key={file.path} value={file.path}>{file.path}</option>)}</select>}</div>}
      {error && <p className="import-error" role="alert">{error}</p>}
    </section>
  );
}
