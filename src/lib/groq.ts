import { ChatGroq } from "@langchain/groq";
import { PERSONA_BY_ID, roastPromptTemplate, TONE_BY_INTENSITY } from "@/lib/prompts";
import { roastResultSchema } from "@/lib/validations";
import type { Intensity, Language, Persona, RoastResult } from "@/types";

export const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";

export async function roastCode(
  code: string,
  language: Language,
  intensity: Intensity,
  persona: Persona = "tech_lead"
): Promise<RoastResult> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Groq is not configured. Add GROQ_API_KEY to your environment or .env.local.");
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

  const chatModel = new ChatGroq({
    apiKey,
    model,
    temperature: 0.75,
    maxTokens: 8000,
    maxRetries: 1,
  });

  const structuredLlm = chatModel.withStructuredOutput(roastResultSchema);
  const chain = roastPromptTemplate.pipe(structuredLlm);

  const tone = TONE_BY_INTENSITY[intensity];
  const personaPrompt = PERSONA_BY_ID[persona];

  let rawResult: unknown;
  try {
    rawResult = await chain.invoke({
      tone,
      persona: personaPrompt,
      language,
      code,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      if (
        msg.includes("parse") ||
        msg.includes("json") ||
        msg.includes("schema") ||
        msg.includes("format") ||
        msg.includes("outputparser")
      ) {
        throw new Error("The AI response did not match the expected format. Please try again.");
      }
    }
    throw error;
  }

  if (!rawResult || typeof rawResult !== "object") {
    throw new Error("The AI returned an empty response. Please try again.");
  }

  const validation = roastResultSchema.safeParse(rawResult);
  if (!validation.success) {
    throw new Error("The AI response did not match the expected format. Please try again.");
  }

  return validation.data;
}
