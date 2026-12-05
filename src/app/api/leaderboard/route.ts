import { NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/reviews";
import { hasRedis } from "@/lib/redis";

export async function GET() {
  if (!hasRedis()) return NextResponse.json({ error: "Leaderboard storage is not configured." }, { status: 503 });
  try {
    const entries = await getLeaderboard();
    return NextResponse.json({ entries: entries.map(({ id, username, score, verdict, createdAt }) => ({ id, username, score, verdict, createdAt })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load the leaderboard." }, { status: 502 });
  }
}
