import { NextResponse } from "next/server";
import { z } from "zod";
import { getReview, publishReview, unpublishReview } from "@/lib/reviews";
import { hasRedis } from "@/lib/redis";
import { visitorFromRequest } from "@/lib/visitor";

const schema = z.object({ reviewId: z.string().uuid(), leaderboard: z.boolean().default(false) });

export async function POST(request: Request) {
  if (!hasRedis()) return NextResponse.json({ error: "Sharing is not configured." }, { status: 503 });
  try {
    const { visitor, cookie } = visitorFromRequest(request);
    if (cookie) return NextResponse.json({ error: "This review belongs to another browser." }, { status: 403 });
    const input = schema.parse(await request.json());
    const review = await getReview(input.reviewId);
    if (!review) return NextResponse.json({ error: "Review expired or was not found." }, { status: 404 });
    if (review.visitorId !== visitor.id) return NextResponse.json({ error: "You cannot publish this review." }, { status: 403 });
    const publicReview = await publishReview(review, input.leaderboard);
    return NextResponse.json({ id: publicReview.id, leaderboard: publicReview.leaderboard });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Invalid review request." }, { status: 400 });
    return NextResponse.json({ error: "Could not publish this roast. Please try again." }, { status: 502 });
  }
}

export async function DELETE(request: Request) {
  if (!hasRedis()) return NextResponse.json({ error: "Sharing is not configured." }, { status: 503 });
  try {
    const { visitor, cookie } = visitorFromRequest(request);
    if (cookie) return NextResponse.json({ error: "This review belongs to another browser." }, { status: 403 });
    const { reviewId } = schema.parse(await request.json());
    const review = await getReview(reviewId);
    if (!review || review.visitorId !== visitor.id) return NextResponse.json({ error: "You cannot remove this review." }, { status: 403 });
    await unpublishReview(reviewId);
    return NextResponse.json({ removed: true });
  } catch {
    return NextResponse.json({ error: "Could not remove this roast." }, { status: 502 });
  }
}
