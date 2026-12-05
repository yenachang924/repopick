import { NextResponse } from "next/server";
import { getDecisions, getRepos, getWeights } from "@/lib/db";
import { matchedKeywordsOf, rankRepos, scoreRepo } from "@/lib/scoring";
import type { RankedRepoCard } from "@/lib/types";

export async function GET() {
  const decisions = getDecisions();
  const yesSet = new Set(
    decisions.filter((d) => d.verdict === "yes").map((d) => d.fullName)
  );

  const allRepos = getRepos();
  const weights = getWeights();

  const yesRepos = allRepos.filter((r) => yesSet.has(r.fullName));
  const rankedYes = rankRepos(yesRepos, weights);

  const picks: RankedRepoCard[] = rankedYes.map((repo) => ({
    ...repo,
    score: scoreRepo(repo, weights),
    matchedKeywords: matchedKeywordsOf(repo, weights),
  }));

  const topKeywords = Object.entries(weights)
    .map(([keyword, weight]) => ({ keyword, weight }))
    .sort((a, b) => b.weight - a.weight || a.keyword.localeCompare(b.keyword))
    .slice(0, 10);

  return NextResponse.json({
    picks,
    topKeywords,
    stats: {
      totalDecided: decisions.length,
      yesCount: yesSet.size,
      noCount: decisions.length - yesSet.size,
    },
  });
}
