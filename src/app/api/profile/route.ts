import { NextRequest, NextResponse } from "next/server";
import { bumpWeight, getWeights, upsertRepo } from "@/lib/db";
import { searchRepos } from "@/lib/github";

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

  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray((body as { keywords?: unknown }).keywords)
  ) {
    return NextResponse.json(
      { error: "keywords must be a non-empty string array" },
      { status: 400 }
    );
  }

  const rawKeywords = (body as { keywords: unknown[] }).keywords;
  const keywords = rawKeywords
    .filter((k): k is string => typeof k === "string")
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 0);

  if (keywords.length === 0) {
    return NextResponse.json(
      { error: "At least one non-empty keyword is required" },
      { status: 400 }
    );
  }

  const uniqueKeywords = [...new Set(keywords)];
  for (const kw of uniqueKeywords) {
    bumpWeight(kw, 1.0);
  }

  const repos = await searchRepos(uniqueKeywords, 30);
  for (const repo of repos) {
    upsertRepo(repo);
  }

  return NextResponse.json({
    keywords: uniqueKeywords,
    repoCount: repos.length,
    weights: getWeights(),
  });
}
