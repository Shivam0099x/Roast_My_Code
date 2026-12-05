import type { Language } from "@/types";

type FileChoice = { path: string; language: Language; size: number };
type ImportResult = { title: string; sourceUrl: string; kind: "file" | "repo" | "pr" | "gist"; files: FileChoice[]; selectedPath: string; code: string; language: Language };

const extensions: Record<string, Language> = {
  js: "JavaScript", jsx: "JavaScript", mjs: "JavaScript", cjs: "JavaScript",
  ts: "TypeScript", tsx: "TypeScript", py: "Python", java: "Java",
  cpp: "C++", cc: "C++", cxx: "C++", hpp: "C++", go: "Go", php: "PHP",
};

function languageFor(path: string): Language | null {
  return extensions[path.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

function validPart(part: string) {
  return /^[a-zA-Z0-9_.-]+$/.test(part) && part !== "." && part !== "..";
}

function validPathPart(part: string) {
  return Boolean(part) && part !== "." && part !== ".." && !/[\\/\0]/.test(part);
}

async function githubApi<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN?.trim();
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "roast-my-code", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) throw new Error("That public GitHub resource was not found.");
  if (response.status === 403 || response.status === 429) throw new Error("GitHub rate limit reached. Please try again later.");
  if (!response.ok) throw new Error("GitHub could not load this link.");
  return response.json() as Promise<T>;
}

async function fileContent(owner: string, repo: string, path: string, ref: string): Promise<string> {
  const segments = path.split("/");
  if (!segments.every(validPathPart)) throw new Error("Invalid file path.");
  const data = await githubApi<{ type: string; size: number; content?: string; encoding?: string }>(
    `/repos/${owner}/${repo}/contents/${segments.map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(ref)}`
  );
  if (data.type !== "file" || data.size > 150000 || data.encoding !== "base64" || !data.content) throw new Error("Choose a source file under 150 KB.");
  const code = Buffer.from(data.content.replace(/\s/g, ""), "base64").toString("utf8");
  if (!code.trim() || code.length > 100000) throw new Error("Choose a nonempty file under 100,000 characters.");
  return code;
}

export async function importGitHub(rawUrl: string, selectedPath?: string): Promise<ImportResult> {
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new Error("Paste a valid public GitHub or Gist URL."); }
  if (url.protocol !== "https:" || !["github.com", "www.github.com", "gist.github.com"].includes(url.hostname) || url.port || url.username || url.password) {
    throw new Error("Only public github.com and gist.github.com links are supported.");
  }
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (url.hostname === "gist.github.com") {
    const id = parts.at(-1);
    if (!id || !/^[0-9a-f]{5,40}$/i.test(id)) throw new Error("Invalid Gist URL.");
    const gist = await githubApi<{ public: boolean; files: Record<string, { filename: string; size: number; content?: string; truncated: boolean }> }>(`/gists/${id}`);
    if (!gist.public) throw new Error("Only public Gists can be imported.");
    const choices = Object.values(gist.files).filter((file) => languageFor(file.filename) && file.size <= 150000)
      .map((file) => ({ path: file.filename, language: languageFor(file.filename)!, size: file.size }));
    if (!choices.length) throw new Error("This Gist has no supported source files.");
    const chosen = choices.find((file) => file.path === selectedPath) ?? (selectedPath ? null : choices[0]);
    if (!chosen) throw new Error("That file is not in this Gist.");
    const file = gist.files[chosen.path];
    if (file.truncated || !file.content) throw new Error("This Gist file is too large to import.");
    if (!file.content.trim() || file.content.length > 100000) throw new Error("Choose a nonempty file under 100,000 characters.");
    return { title: `Gist ${id.slice(0, 8)}`, sourceUrl: url.toString(), kind: "gist", files: choices, selectedPath: chosen.path, code: file.content, language: chosen.language };
  }

  const [owner, repo, action] = parts;
  if (!owner || !repo || !validPart(owner) || !validPart(repo)) throw new Error("Invalid GitHub repository URL.");
  const base = `/repos/${owner}/${repo}`;
  const repository = await githubApi<{ private: boolean; default_branch: string }>(base);
  if (repository.private) throw new Error("Only public repositories can be imported.");
  if (action === "blob") {
    if (parts.length < 5) throw new Error("Paste a link to a source file.");
    let lastError: unknown;
    for (let split = 4; split < parts.length; split++) {
      const ref = parts.slice(3, split).join("/");
      const path = parts.slice(split).join("/");
      if (!languageFor(path)) continue;
      try {
        const code = await fileContent(owner, repo, path, ref);
        const choice = { path, language: languageFor(path)!, size: code.length };
        return { title: `${owner}/${repo}`, sourceUrl: url.toString(), kind: "file", files: [choice], selectedPath: path, code, language: choice.language };
      } catch (error) {
        lastError = error;
        if (!(error instanceof Error) || !error.message.includes("not found")) break;
      }
    }
    throw lastError ?? new Error("Only supported source files can be roasted.");
  }
  if (action && action !== "pull") throw new Error("Use a repository, file, pull request, or Gist URL.");

  let choices: FileChoice[];
  let ref: string;
  let kind: "repo" | "pr";
  if (action === "pull") {
    const number = parts[3];
    if (!number || !/^[1-9]\d*$/.test(number)) throw new Error("Invalid pull request URL.");
    const pr = await githubApi<{ head: { sha: string } }>(`${base}/pulls/${number}`);
    const files = await githubApi<{ filename: string; status: string; changes: number }[]>(`${base}/pulls/${number}/files?per_page=100`);
    choices = files.filter((file) => file.status !== "removed" && languageFor(file.filename)).map((file) => ({ path: file.filename, language: languageFor(file.filename)!, size: file.changes }));
    ref = pr.head.sha;
    kind = "pr";
  } else {
    ref = repository.default_branch;
    const tree = await githubApi<{ tree: { path: string; type: string; size?: number }[]; truncated: boolean }>(`${base}/git/trees/${encodeURIComponent(ref)}?recursive=1`);
    choices = tree.tree.filter((file) => file.type === "blob" && languageFor(file.path) && (file.size ?? 0) <= 150000)
      .slice(0, 100).map((file) => ({ path: file.path, language: languageFor(file.path)!, size: file.size ?? 0 }));
    kind = "repo";
  }
  if (!choices.length) throw new Error("No supported source files were found in this link.");
  const chosen = choices.find((file) => file.path === selectedPath) ?? (selectedPath ? null : choices[0]);
  if (!chosen) throw new Error("That file is not in this link.");
  const code = await fileContent(owner, repo, chosen.path, ref);
  return { title: `${owner}/${repo}${kind === "pr" ? ` PR #${parts[3]}` : ""}`, sourceUrl: url.toString(), kind, files: choices, selectedPath: chosen.path, code, language: chosen.language };
}
