import { describe, expect, it } from "vitest";
import { applyDecision, keywordsOf, rankRepos, scoreRepo } from "./scoring";
import type { RepoCard } from "./types";

const repoA: RepoCard = {
  fullName: "acme/ai-agent",
  description: "AI agent in TypeScript",
  stars: 1000,
  language: "TypeScript",
  topics: ["AI", "Agent", "typescript"],
  url: "https://github.com/acme/ai-agent",
};

const repoB: RepoCard = {
  fullName: "acme/rust-cli",
  description: "Fast CLI in Rust",
  stars: 5000,
  language: "Rust",
  topics: ["cli", "search"],
  url: "https://github.com/acme/rust-cli",
};

const repoC: RepoCard = {
  fullName: "acme/popular-cli",
  description: "Another Rust CLI with more stars",
  stars: 9000,
  language: "Rust",
  topics: ["cli", "search"],
  url: "https://github.com/acme/popular-cli",
};

describe("Rule-based personalization scoring", () => {
  it("keywordsOf normalizes topics and language to lowercase without duplicates", () => {
    expect(keywordsOf(repoA)).toEqual(["ai", "agent", "typescript"]);
    expect(keywordsOf({ topics: ["Go", " cli "], language: null })).toEqual([
      "go",
      "cli",
    ]);
  });

  it("applyDecision adds +1.0 for yes and -0.5 for no without mutating input", () => {
    const initial = { ai: 1.0 };
    const afterYes = applyDecision(repoA, "yes", initial);
    expect(initial).toEqual({ ai: 1.0 });
    expect(afterYes).toEqual({ ai: 2.0, agent: 1.0, typescript: 1.0 });

    const afterNo = applyDecision(repoA, "no", afterYes);
    expect(afterNo).toEqual({ ai: 1.5, agent: 0.5, typescript: 0.5 });
  });

  it("scoreRepo sums weights of matching keywords", () => {
    const weights = { ai: 2.0, agent: 1.5, rust: -0.5 };
    expect(scoreRepo(repoA, weights)).toBe(3.5);
    expect(scoreRepo(repoB, weights)).toBe(-0.5);
  });

  it("rankRepos sorts by score descending, breaking ties by stars descending", () => {
    const weights = { cli: 1.0, rust: 1.0, ai: 0.5 };
    const ranked = rankRepos([repoA, repoB, repoC], weights);
    // repoB and repoC both score 2.0; repoC has more stars (9000 > 5000)
    // repoA scores 0.5
    expect(ranked.map((r) => r.fullName)).toEqual([
      "acme/popular-cli",
      "acme/rust-cli",
      "acme/ai-agent",
    ]);
  });
});
