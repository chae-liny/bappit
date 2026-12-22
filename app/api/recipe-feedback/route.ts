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

  const { action, recipeId, resultId, rating, reasons, opinion, sessionKey } =
    body as Record<string, unknown>;

  if (
    typeof action !== "string" ||
    !["rate", "detail"].includes(action) ||
    typeof recipeId !== "string" ||
    !recipeId.trim() ||
    typeof rating !== "string" ||
    !["positive", "negative"].includes(rating) ||
    typeof sessionKey !== "string" ||
    !sessionKey.trim()
  ) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const entry = {
    id: crypto.randomUUID(),
    type: "recipe_feedback",
    action,
    recipeId: recipeId.trim(),
    resultId: typeof resultId === "string" ? resultId.trim() : null,
    rating,
    reasons: Array.isArray(reasons) ? reasons.filter((r): r is string => typeof r === "string") : [],
    opinion: action === "detail" && typeof opinion === "string" ? opinion.trim() : null,
    sessionKey: sessionKey.trim(),
    source: "recipe_card",
    createdAt: new Date().toISOString(),
  };

  const dataDir = path.join(process.cwd(), "data");
  const filePath = path.join(dataDir, "recipe-feedback.jsonl");

  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.appendFile(filePath, JSON.stringify(entry) + "\n", "utf-8");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[recipe-feedback] write error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
