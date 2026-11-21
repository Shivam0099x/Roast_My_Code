export const LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "PHP", "Other"] as const;
export const INTENSITIES = ["friendly", "savage", "nuclear"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Intensity = (typeof INTENSITIES)[number];
export type Severity = "critical" | "high" | "medium" | "low";
export type Finding = { title: string; severity: Severity; category: string; explanation: string; suggestion: string; line: number | null };
export type RoastResult = { score: number; verdict: string; roast: string; summary: string; findings: Finding[]; improvedCode: string; improvements: string[] };
