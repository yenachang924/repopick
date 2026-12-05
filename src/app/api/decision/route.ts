import { NextRequest, NextResponse } from "next/server";
import {
  bumpWeight,
  getDecisions,
  getRepoByFullName,
  getWeights,
  saveDecision,
} from "@/lib/db";
import { keywordsOf, NO_DELTA, YES_DELTA } from "@/lib/scoring";
import type { Verdict } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "fullName and verdict ('yes' | 'no') are required" },
      { status: 400 }
    );
  }

  const { fullName, verdict } = body as {
    fullName?: unknown;
    verdict?: unknown;
  };

  if (
    typeof fullName !== "string" ||
    fullName.trim().length === 0 ||
    (verdict !== "yes" && verdict !== "no")
  ) {
    return NextResponse.json(
      { error: "fullName (non-empty string) and verdict ('yes' | 'no') are required" },
      { status: 400 }
    );
  }

  const trimmedName = fullName.trim();
  const repo = getRepoByFullName(trimmedName);
  if (!repo) {
    return NextResponse.json(
      { error: `Repository '${trimmedName}' not found` },
      { status: 400 }
    );
  }

  const decision = saveDecision(trimmedName, verdict as Verdict);
  const delta = verdict === "yes" ? YES_DELTA : NO_DELTA;
  for (const kw of keywordsOf(repo)) {
    bumpWeight(kw, delta);
  }

  return NextResponse.json({
    decision,
    decidedCount: getDecisions().length,
    weights: getWeights(),
  });
}
