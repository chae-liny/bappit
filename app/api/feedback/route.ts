import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const { text, source } = body as Record<string, unknown>;
  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const entry = {
    id: crypto.randomUUID(),
    type: "service_opinion",
    text: text.trim(),
    source: typeof source === "string" ? source : "unknown",
    createdAt: new Date().toISOString(),
  };

  const dataDir = path.join(process.cwd(), "data");
  const filePath = path.join(dataDir, "feedback.jsonl");

  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.appendFile(filePath, JSON.stringify(entry) + "\n", "utf-8");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[feedback] write error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
