import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const COOKIE = "roast_visitor";
const adjectives = ["Crispy", "Spicy", "Sleepy", "Chaotic", "Toasty", "Sneaky", "Wobbly", "Brave", "Fiery", "Nerdy"];
const nouns = ["Compiler", "Debugger", "Commit", "Loop", "Semicolon", "Stack", "Pixel", "Runtime", "Variable", "Pointer"];

function signature(id: string, secret: string) {
  return createHmac("sha256", secret).update(id).digest("hex");
}

function nameFor(id: string) {
  const hex = createHmac("sha256", "roast-name-v1").update(id).digest();
  return `${adjectives[hex[0] % adjectives.length]}${nouns[hex[1] % nouns.length]}${(hex[2] * 256 + hex[3]) % 10000}`;
}

export type Visitor = { id: string; name: string };

export function visitorFromRequest(request: Request): { visitor: Visitor; cookie?: string } {
  const secret = process.env.ANON_SECRET;
  if (!secret || secret.length < 32) throw new Error("Anonymous identity is not configured.");
  const value = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (value) {
    const [id, given] = value.split(".");
    if (/^[0-9a-f-]{36}$/.test(id ?? "") && /^[0-9a-f]{64}$/.test(given ?? "")) {
      const expected = Buffer.from(signature(id, secret), "hex");
      if (timingSafeEqual(expected, Buffer.from(given, "hex"))) return { visitor: { id, name: nameFor(id) } };
    }
  }
  const id = randomUUID();
  return { visitor: { id, name: nameFor(id) }, cookie: `${id}.${signature(id, secret)}` };
}

export function setVisitorCookie(response: NextResponse, cookie?: string) {
  if (cookie) response.cookies.set(COOKIE, cookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}
