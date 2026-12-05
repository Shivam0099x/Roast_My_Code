import { randomUUID } from "node:crypto";
import type { RoastResult } from "@/types";
import { redis } from "@/lib/redis";

type ShareableResult = Pick<RoastResult, "score" | "verdict" | "roast" | "summary" | "findings">;
export type StoredReview = { id: string; visitorId: string; username: string; result: ShareableResult; createdAt: string };
export type PublicReview = { id: string; username: string; score: number; verdict: string; roast: string; summary: string; findings: RoastResult["findings"]; createdAt: string; leaderboard: boolean };

export async function saveReview(visitorId: string, username: string, result: RoastResult) {
  const { score, verdict, roast, summary, findings } = result;
  const record: StoredReview = { id: randomUUID(), visitorId, username, result: { score, verdict, roast, summary, findings }, createdAt: new Date().toISOString() };
  await redis("SET", `roast:private:${record.id}`, JSON.stringify(record));
  return record.id;
}

export async function getReview(id: string): Promise<StoredReview | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const value = await redis<string | null>("GET", `roast:private:${id}`);
  return value ? JSON.parse(value) as StoredReview : null;
}

export async function getPublicReview(id: string): Promise<PublicReview | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const value = await redis<string | null>("GET", `roast:public:${id}`);
  return value ? JSON.parse(value) as PublicReview : null;
}

export async function publishReview(review: StoredReview, leaderboard: boolean) {
  const existing = await getPublicReview(review.id);
  const record: PublicReview = {
    id: review.id, username: review.username, score: review.result.score,
    verdict: review.result.verdict, roast: review.result.roast,
    summary: review.result.summary, findings: review.result.findings,
    createdAt: review.createdAt, leaderboard: leaderboard || Boolean(existing?.leaderboard),
  };
  await redis("SET", `roast:public:${review.id}`, JSON.stringify(record));
  if (record.leaderboard) await redis("ZADD", "roast:leaderboard", record.score, record.id);
  return record;
}

export async function unpublishReview(id: string) {
  await redis("ZREM", "roast:leaderboard", id);
  await redis("DEL", `roast:public:${id}`);
}

export async function getLeaderboard(): Promise<PublicReview[]> {
  const ids = await redis<string[]>("ZRANGE", "roast:leaderboard", 0, 49);
  if (!ids?.length) return [];
  const values = await redis<(string | null)[]>("MGET", ...ids.map((id) => `roast:public:${id}`));
  return values.filter((value): value is string => Boolean(value)).map((value) => JSON.parse(value) as PublicReview);
}
