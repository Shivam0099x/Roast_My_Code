import { NextResponse } from "next/server";
import { ChatGroq } from "@langchain/groq";
import { z } from "zod";
import { LANGUAGES } from "@/types";
import { DEFAULT_GROQ_MODEL } from "@/lib/groq";

export const runtime = "nodejs";
export const maxDuration = 40;

const editorAiSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("example"),
    language: z.enum(LANGUAGES),
  }),
  z.object({
    action: z.literal("convert"),
    code: z.string().trim().min(1).max(100000),
    fromLanguage: z.enum(LANGUAGES),
    toLanguage: z.enum(LANGUAGES),
  }),
]);

const EXAMPLE_TOPICS = [
  "user authentication and password checking",
  "shopping cart discount and tax calculation",
  "rate-limited API retry loop",
  "file upload and path validation",
  "SQL query builder for search filters",
  "in-memory cache with expiration",
  "async webhook event processor",
  "date range and timezone scheduler",
];

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```[\w+-]*\r?\n([\s\S]*?)\r?\n```$/);
  return match ? match[1].trim() : trimmed;
}

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const input = editorAiSchema.parse(payload);

    const apiKey = process.env.GROQ_EDITOR_API_KEY?.trim() || process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Groq is not configured. Add GROQ_EDITOR_API_KEY or GROQ_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
    const chatModel = new ChatGroq({
      apiKey,
      model,
      temperature: input.action === "example" ? 0.95 : 0.2,
      maxTokens: 4000,
      maxRetries: 1,
    });

    if (input.action === "example") {
      const topic = EXAMPLE_TOPICS[Math.floor(Math.random() * EXAMPLE_TOPICS.length)];
      const response = await chatModel.invoke([
        [
          "system",
          `You generate short, realistic, slightly flawed ${input.language} code snippets (12 to 28 lines) for a code-roasting app. Include 2-4 subtle or funny real-world bugs/anti-patterns (e.g., off-by-one, SQL injection, race condition, mutable default, loose equality, swallowed errors). Return ONLY raw ${input.language} code—no markdown fences, no explanations.`,
        ],
        [
          "human",
          `Generate a fresh ${input.language} snippet about: ${topic}. Random seed: ${Date.now()}.`,
        ],
      ]);

      const code = stripCodeFences(String(response.content ?? ""));
      return NextResponse.json({ code });
    }

    const response = await chatModel.invoke([
      [
        "system",
        `You are an expert polyglot compiler. Convert the user's ${input.fromLanguage} code into idiomatic ${input.toLanguage} while preserving its exact logic (including any bugs or quirks). Return ONLY the raw ${input.toLanguage} code—no markdown fences, no commentary.`,
      ],
      ["human", input.code],
    ]);

    const code = stripCodeFences(String(response.content ?? ""));
    return NextResponse.json({ code });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid request." }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Editor AI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
