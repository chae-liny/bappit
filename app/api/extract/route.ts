import { NextRequest, NextResponse } from "next/server";
import { DUMMY_EXTRACTION } from "@/lib/dummy-data";

// M1: Returns dummy extraction result.
// M2: Replace with real Claude API call.
export async function POST(req: NextRequest) {
  try {
    await req.formData(); // consume body

    // Simulate network latency
    await new Promise((r) => setTimeout(r, 1200));

    return NextResponse.json(DUMMY_EXTRACTION);
  } catch {
    return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
  }
}
