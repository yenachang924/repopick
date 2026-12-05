import type { KeywordWeights, RepoCard, Verdict } from "./types";

export const YES_DELTA = 1.0;
export const NO_DELTA = -0.5;
export const HOLD_DELTA = 0;

export function keywordsOf(
  repo: Pick<RepoCard, "topics" | "language">
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const topic of repo.topics ?? []) {
    const normalized = topic.trim().toLowerCase();
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }

  if (repo.language) {
    const lang = repo.language.trim().toLowerCase();
    if (lang && !seen.has(lang)) {
      seen.add(lang);
      result.push(lang);
    }
  }

  return result;
}

export function applyDecision(
  repo: Pick<RepoCard, "topics" | "language">,
  verdict: Verdict,
  weights: KeywordWeights
): KeywordWeights {
  const delta =
    verdict === "yes" ? YES_DELTA : verdict === "no" ? NO_DELTA : HOLD_DELTA;
  const next: KeywordWeights = { ...weights };

  if (delta === 0) return next;

  for (const kw of keywordsOf(repo)) {
    const current = next[kw] ?? 0;
    next[kw] = Number((current + delta).toFixed(4));
  }

  return next;
}

export function matchedKeywordsOf(
  repo: Pick<RepoCard, "topics" | "language">,
  weights: KeywordWeights
): string[] {
  return keywordsOf(repo).filter((kw) => (weights[kw] ?? 0) > 0);
}

export function scoreRepo(
  repo: Pick<RepoCard, "topics" | "language">,
  weights: KeywordWeights
): number {
  let sum = 0;
  for (const kw of keywordsOf(repo)) {
    const w = weights[kw];
    if (typeof w === "number" && Number.isFinite(w)) {
      sum += w;
    }
  }
  return Number(sum.toFixed(4));
}

export function rankRepos(
  repos: RepoCard[],
  weights: KeywordWeights
): RepoCard[] {
  return [...repos].sort((a, b) => {
    const diff = scoreRepo(b, weights) - scoreRepo(a, weights);
    if (diff !== 0) return diff;
    return b.stars - a.stars;
  });
}
