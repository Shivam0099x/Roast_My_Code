import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { roastCode } from "@/lib/groq";
import { roastRequestSchema } from "@/lib/validations";
import { hasRedis, redis } from "@/lib/redis";
import { publishReview, saveReview, getReview } from "@/lib/reviews";
import { setVisitorCookie, visitorFromRequest } from "@/lib/visitor";

export const runtime = "nodejs";
export const maxDuration = 70;

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const input = roastRequestSchema.parse(payload);
    let identity: ReturnType<typeof visitorFromRequest> | null = null;
    if (hasRedis() && process.env.ANON_SECRET) {
      try {
        identity = visitorFromRequest(request);
        const quotaKey = `roast:quota:${identity.visitor.id}:${new Date().toISOString().slice(0, 10)}`;
        const count = await redis<number>("INCR", quotaKey);
        if (count === 1) await redis("EXPIRE", quotaKey, 60 * 60 * 48);
        if (count > 15) return setVisitorCookie(NextResponse.json({ error: "Daily roast limit reached. Come back tomorrow." }, { status: 429 }), identity.cookie);
      } catch { identity = null; /* Keep the existing review flow available during a storage outage. */ }
    }
    const result = await roastCode(input.code, input.language, input.intensity, input.persona);
    let reviewId: string | undefined;
    let leaderboardStatus: "posted" | "unavailable" | undefined = input.postToLeaderboard ? "unavailable" : undefined;
    if (identity) {
      try {
        reviewId = await saveReview(identity.visitor.id, identity.visitor.name, result);
        if (input.postToLeaderboard) {
          const review = await getReview(reviewId);
          if (!review) throw new Error("Saved review was not found.");
          await publishReview(review, true);
          leaderboardStatus = "posted";
        }
      } catch { /* Review still works if storage or publishing fails. */ }
    }
    return setVisitorCookie(NextResponse.json({ ...result, reviewId, leaderboardStatus }), identity?.cookie);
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
