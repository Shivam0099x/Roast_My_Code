import { NextResponse } from "next/server";
import { z } from "zod";
import { importGitHub } from "@/lib/github-import";

const schema = z.object({ url: z.string().url().max(2000), selectedPath: z.string().max(500).optional() });

export async function POST(request: Request) {
  try {
    const { url, selectedPath } = schema.parse(await request.json());
    return NextResponse.json(await importGitHub(url, selectedPath));
  } catch (error) {
    const message = error instanceof z.ZodError ? "Paste a valid GitHub URL." : error instanceof Error ? error.message : "Could not import that link.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
