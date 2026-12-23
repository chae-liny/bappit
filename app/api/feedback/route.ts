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

  // 파일 저장은 best-effort — Vercel 서버리스에서 실패해도 클라이언트를 차단하지 않음
  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.appendFile(filePath, JSON.stringify(entry) + "\n", "utf-8");
  } catch (err) {
    console.error("[feedback] write error (non-fatal):", err);
  }
  return NextResponse.json({ ok: true });
}
