import { NextRequest, NextResponse } from "next/server";
import { applyDecision } from "@/lib/scoring";
import type { KeywordWeights, RepoCard, Verdict } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "repo (or fullName) and verdict ('yes' | 'hold' | 'no') are required" },
      { status: 400 }
    );
  }

  const { fullName, repo, verdict, weights } = body as {
    fullName?: unknown;
    repo?: unknown;
    verdict?: unknown;
    weights?: unknown;
  };

  if (verdict !== "yes" && verdict !== "hold" && verdict !== "no") {
    return NextResponse.json(
      { error: "verdict must be 'yes', 'hold', or 'no'" },
      { status: 400 }
    );
  }

  const repoObj =
    repo && typeof repo === "object" ? (repo as Partial<RepoCard>) : null;
  const resolvedName =
    typeof fullName === "string" && fullName.trim().length > 0
      ? fullName.trim()
      : typeof repoObj?.fullName === "string" && repoObj.fullName.trim().length > 0
      ? repoObj.fullName.trim()
      : "";

  if (!resolvedName) {
    return NextResponse.json(
      { error: "fullName is required" },
      { status: 400 }
    );
  }

  const baseWeights: KeywordWeights =
    weights && typeof weights === "object" ? (weights as KeywordWeights) : {};

  const nextWeights = repoObj
    ? applyDecision(
        {
          topics: Array.isArray(repoObj.topics) ? repoObj.topics : [],
          language:
            typeof repoObj.language === "string" ? repoObj.language : null,
        },
        verdict as Verdict,
        baseWeights
      )
    : baseWeights;

  return NextResponse.json({
    decision: {
      fullName: resolvedName,
      verdict,
      decidedAt: new Date().toISOString(),
    },
    weights: nextWeights,
  });
}
