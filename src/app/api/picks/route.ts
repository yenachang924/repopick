import { NextRequest, NextResponse } from "next/server";
import { matchedKeywordsOf, rankRepos, scoreRepo } from "@/lib/scoring";
import type {
  Decision,
  KeywordWeights,
  RankedRepoCard,
  RepoCard,
} from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { repos, decisions, weights } = body as {
    repos?: unknown;
    decisions?: unknown;
    weights?: unknown;
  };

  const repoList = Array.isArray(repos) ? (repos as RepoCard[]) : [];
  const decisionList = Array.isArray(decisions)
    ? (decisions as Decision[])
    : [];
  const weightMap: KeywordWeights =
    weights && typeof weights === "object" ? (weights as KeywordWeights) : {};

  const yesSet = new Set(
    decisionList.filter((d) => d.verdict === "yes").map((d) => d.fullName)
  );
  const yesRepos = repoList.filter((r) => yesSet.has(r.fullName));
  const rankedYes = rankRepos(yesRepos, weightMap);

  const picks: RankedRepoCard[] = rankedYes.map((repo) => ({
    ...repo,
    score: scoreRepo(repo, weightMap),
    matchedKeywords: matchedKeywordsOf(repo, weightMap),
  }));

  const topKeywords = Object.entries(weightMap)
    .map(([keyword, weight]) => ({ keyword, weight }))
    .sort((a, b) => b.weight - a.weight || a.keyword.localeCompare(b.keyword))
    .slice(0, 10);

  return NextResponse.json({
    picks,
    topKeywords,
    stats: {
      totalDecided: decisionList.length,
      yesCount: yesSet.size,
      noCount: decisionList.length - yesSet.size,
    },
  });
}

export async function GET() {
  return NextResponse.json({
    picks: [],
    topKeywords: [],
    stats: {
      totalDecided: 0,
      yesCount: 0,
      noCount: 0,
    },
  });
}
