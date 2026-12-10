import { NextRequest, NextResponse } from "next/server";
import { getDummyVerdict } from "@/lib/dummy-data";

interface VerdictRequest {
  excludedIds: string[];
  excludedReplacements?: string[];
}

// M1: Returns dummy verdict result.
// M2: Replace with real Claude API call using ingredients and flags.
export async function POST(req: NextRequest) {
  try {
    const body: VerdictRequest = await req.json();
    const { excludedIds = [], excludedReplacements = [] } = body;

    // Simulate network latency
    await new Promise((r) => setTimeout(r, 1500));

    const verdict = getDummyVerdict(excludedIds, excludedReplacements);
    return NextResponse.json(verdict);
  } catch {
    return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
  }
}
