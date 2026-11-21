# Roast My Code 🔥

A dark, responsive code review and roast app powered by Groq and LangChain.

## Setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `GROQ_API_KEY`. Optionally set `GROQ_MODEL` (defaults to `llama-3.3-70b-versatile`).
4. Run `npm run dev` and open http://localhost:3000.

The API key is only read by the server route at `/api/roast`; it is never sent to the browser. Submitted source code is sent to Groq for analysis and is never executed. Without valid Groq credentials the analysis endpoint will return a configuration error; the local interface remains usable.

Use `npm run typecheck` and `npm run build` to check the project.
