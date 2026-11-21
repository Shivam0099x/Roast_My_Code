# Roast My Code 🔥

A dark, responsive code review and roast app powered by the Cerebras API.

## Setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `CEREBRAS_API_KEY`. Optionally set `CEREBRAS_MODEL` (defaults to `gpt-oss-120b`; availability depends on your Cerebras account).
4. Run `npm run dev` and open http://localhost:3000.

The API key is only read by the server route at `/api/roast`; it is never sent to the browser. Submitted source code is sent to Cerebras for analysis and is never executed. Without valid Cerebras credentials the analysis endpoint will return a configuration error; the local interface remains usable.

Use `npm run typecheck` and `npm run build` to check the project.
