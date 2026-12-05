import { NextRequest, NextResponse } from "next/server";
import { getFixtureRepos } from "@/lib/github";
import { matchedKeywordsOf, rankRepos, scoreRepo } from "@/lib/scoring";
import type { KeywordWeights, RankedRepoCard, RepoCard } from "@/lib/types";

function rankAndFormat(
  repos: RepoCard[],
  weights: KeywordWeights,
  decided: string[],
  limit: number
) {
  const decidedSet = new Set(decided);
  const undecided = repos.filter((r) => !decidedSet.has(r.fullName));
  const ranked = rankRepos(undecided, weights).slice(0, limit);

  const cards: RankedRepoCard[] = ranked.map((repo) => ({
    ...repo,
    score: scoreRepo(repo, weights),
    matchedKeywords: matchedKeywordsOf(repo, weights),
  }));

  return {
    cards,
    decidedCount: decidedSet.size,
    remainingCount: undecided.length,
  };
}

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

  return NextResponse.json(rankAndFormat(getFixtureRepos(), {}, [], limit));
}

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

  const { repos, weights, decided, limit } = body as {
    repos?: unknown;
    weights?: unknown;
    decided?: unknown;
    limit?: unknown;
  };

  const repoList = Array.isArray(repos)
    ? (repos as RepoCard[])
    : getFixtureRepos();
  const weightMap =
    weights && typeof weights === "object"
      ? (weights as KeywordWeights)
      : {};
  const decidedList = Array.isArray(decided)
    ? decided.filter((d): d is string => typeof d === "string")
    : [];

  let safeLimit = 10;
  if (limit !== undefined) {
    const parsed = Number(limit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      return NextResponse.json(
        { error: "limit must be an integer between 1 and 100" },
        { status: 400 }
      );
    }
    safeLimit = parsed;
  }

  return NextResponse.json(
    rankAndFormat(repoList, weightMap, decidedList, safeLimit)
  );
}
