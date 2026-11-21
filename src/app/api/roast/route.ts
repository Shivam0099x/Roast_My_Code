import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { roastCode } from "@/lib/cerebras";
import { roastRequestSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const maxDuration = 70;

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const input = roastRequestSchema.parse(payload);
    return NextResponse.json(await roastCode(input.code, input.language, input.intensity));
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message || "Please check your input.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
    const status = /not configured/i.test(message) ? 503 : /rate limit|429/i.test(message) ? 429 : 502;
    return NextResponse.json({ error: status === 429 ? "Cerebras is receiving too many requests. Wait a moment and try again." : message }, { status });
  }
}
