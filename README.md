# Roast My Code 🔥

A dark, responsive code review and roast app powered by Groq and LangChain.

## Setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `GROQ_API_KEY`. Optionally set `GROQ_MODEL` (defaults to `llama-3.3-70b-versatile`).
4. Run `npm run dev` and open http://localhost:3000.

The API key is only read by the server route at `/api/roast`; it is never sent to the browser. Submitted source code is sent to Groq for analysis and is never executed. Without valid Groq credentials the analysis endpoint will return a configuration error; the local interface remains usable.

Use `npm run typecheck` and `npm run build` to check the project.

## GitHub imports, share cards, and leaderboard

Paste a public GitHub file, repository, pull request, or Gist URL into the import box. For repositories, pull requests, and multi-file Gists, select the source file to review. Imports support JavaScript, TypeScript, Python, Java, C++, Go, and PHP; one file is roasted at a time. A GitHub token is optional for public imports, but unauthenticated GitHub API requests have a lower rate limit. Private repositories and secret Gists are not imported.

To enable persistent anonymous names, public roast cards, and the Hall of Shame, create an Upstash Redis database and set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `ANON_SECRET` in `.env.local` and your deployment environment. `ANON_SECRET` must be at least 32 characters; generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep these values server-side. `NEXT_PUBLIC_SITE_URL` is optional but recommended for social previews on your public domain. `GITHUB_TOKEN` is optional for higher GitHub API limits.

The roast endpoint keeps working without Redis, but public cards and the leaderboard require it. Visitors receive a signed, browser-local anonymous identity. The leaderboard checkbox is enabled by default before a roast; users can turn it off to keep that review private. When enabled, a successful review is posted automatically. Users can remove a public roast from the result view. The stored review includes the score, roast, summary, and findings; the original and improved source code are not stored for sharing. AI feedback may still quote snippets of the source. The review endpoint limits each anonymous identity to 15 reviews per UTC day when Redis is configured; this is a basic usage limit, not an anti-abuse guarantee.

After adding deployment environment variables on Vercel, redeploy the project. Existing environment variables are not applied retroactively to a deployment.
