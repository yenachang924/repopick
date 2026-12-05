import { NextRequest, NextResponse } from "next/server";
import { getDecisions, getRepos, getWeights } from "@/lib/db";
import { matchedKeywordsOf, rankRepos, scoreRepo } from "@/lib/scoring";
import type { RankedRepoCard } from "@/lib/types";

export async function GET(req: NextRequest) {
  const limitRaw = req.nextUrl.searchParams.get("limit");
  let limit = 10;
  if (limitRaw !== null) {
    const parsed = Number(limitRaw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      return NextResponse.json(
        { error: "limit must be an integer between 1 and 100" },
        { status: 400 }
      );
    }
    limit = parsed;
  }

  const allRepos = getRepos();
  const decisions = getDecisions();
  const decidedSet = new Set(decisions.map((d) => d.fullName));
  const weights = getWeights();

  const undecided = allRepos.filter((r) => !decidedSet.has(r.fullName));
  const ranked = rankRepos(undecided, weights).slice(0, limit);

  const cards: RankedRepoCard[] = ranked.map((repo) => ({
    ...repo,
    score: scoreRepo(repo, weights),
    matchedKeywords: matchedKeywordsOf(repo, weights),
  }));

  return NextResponse.json({
    cards,
    decidedCount: decisions.length,
    remainingCount: undecided.length,
  });
}
