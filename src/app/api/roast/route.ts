import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { roastCode } from "@/lib/groq";
import { roastRequestSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const maxDuration = 70;

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const input = roastRequestSchema.parse(payload);
    return NextResponse.json(await roastCode(input.code, input.language, input.intensity, input.persona));
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message || "Please check your input.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
    const statusProp =
      typeof error === "object" && error !== null && "status" in error
        ? (error as { status?: unknown }).status
        : undefined;
    const statusCode = typeof statusProp === "number" ? statusProp : undefined;

    let status = 502;
    let clientMessage = message;

    if (/not configured/i.test(message)) {
      status = 503;
      clientMessage = message;
    } else if (statusCode === 429 || /rate limit|429|quota/i.test(message)) {
      status = 429;
      clientMessage = "Groq is receiving too many requests. Wait a moment and try again.";
    } else if (statusCode === 401 || /invalid api key|unauthorized|invalid_api_key/i.test(message)) {
      status = 502;
      clientMessage = "Invalid Groq API key. Please check your credentials.";
    } else if (statusCode === 404 || /model.*not found|model_not_found|does not exist/i.test(message)) {
      status = 502;
      clientMessage = "The configured Groq model is unavailable or invalid. Please check GROQ_MODEL.";
    } else if (/connection error|fetch failed|enotfound|etimedout/i.test(message)) {
      status = 502;
      clientMessage = "Failed to connect to Groq. Please check your network connection and try again.";
    } else if (/unreadable|format|empty response/i.test(message)) {
      status = 502;
      clientMessage = message;
    }

    return NextResponse.json({ error: clientMessage }, { status });
  }
}
