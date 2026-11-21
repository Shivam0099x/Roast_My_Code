import Cerebras from "@cerebras/cerebras_cloud_sdk";
import { makePrompt } from "@/lib/prompts";
import { roastResultSchema } from "@/lib/validations";
import type { Intensity, Language, RoastResult } from "@/types";

export async function roastCode(code: string, language: Language, intensity: Intensity): Promise<RoastResult> {
  const key = process.env.CEREBRAS_API_KEY;
  if (!key) throw new Error("Cerebras is not configured. Add CEREBRAS_API_KEY to .env.local.");
  const client = new Cerebras({ apiKey: key, timeout: 60000, maxRetries: 1 });
  const completion = await client.chat.completions.create({
    model: process.env.CEREBRAS_MODEL || "gpt-oss-120b",
    temperature: 0.7,
    max_completion_tokens: 3500,
    messages: [
      { role: "system", content: "Return a JSON object only. Follow the requested schema exactly." },
      { role: "user", content: makePrompt(code, language, intensity) },
    ],
  });
  const choice = "choices" in completion ? completion.choices?.[0] : undefined;
  const content = choice && "message" in choice ? choice.message.content : undefined;
  if (typeof content !== "string") throw new Error("The AI returned an empty response. Please try again.");
  let parsed: unknown;
  try {
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("The AI returned an unreadable response. Please try again.");
  }
  const validation = roastResultSchema.safeParse(parsed);
  if (!validation.success) throw new Error("The AI response did not match the expected format. Please try again.");
  return validation.data;
}
