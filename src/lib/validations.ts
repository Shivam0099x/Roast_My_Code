import { z } from "zod";
import { INTENSITIES, LANGUAGES, PERSONAS } from "@/types";

export const roastRequestSchema = z.object({
  code: z.string().trim().min(1, "Paste some code first.").max(100000, "Keep the code under 100,000 characters."),
  language: z.enum(LANGUAGES),
  intensity: z.enum(INTENSITIES),
  persona: z.enum(PERSONAS).default("tech_lead"),
  postToLeaderboard: z.boolean().default(false),
});

const findingSchema = z.object({
  title: z.string().min(1).max(160), severity: z.enum(["critical", "high", "medium", "low"]),
  category: z.string().min(1).max(80), explanation: z.string().min(1).max(1200),
  suggestion: z.string().min(1).max(1200), line: z.number().int().positive().nullable(),
});

export const roastResultSchema = z.object({
  score: z.number().int().min(0).max(100), verdict: z.string().min(1).max(100),
  roast: z.string().min(1).max(4000), summary: z.string().min(1).max(2500),
  findings: z.array(findingSchema).max(50), improvedCode: z.string().max(100000),
  improvements: z.array(z.string().min(1).max(500)).max(20),
});
