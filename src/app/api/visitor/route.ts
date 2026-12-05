import { NextResponse } from "next/server";
import { setVisitorCookie, visitorFromRequest } from "@/lib/visitor";

export async function GET(request: Request) {
  try {
    const { visitor, cookie } = visitorFromRequest(request);
    return setVisitorCookie(NextResponse.json({ username: visitor.name }), cookie);
  } catch {
    return NextResponse.json({ error: "Anonymous identity is not configured." }, { status: 503 });
  }
}
