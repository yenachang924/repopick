import { describe, expect, it } from "vitest";
import {
  bumpWeight,
  createDb,
  getDecisions,
  getRepoByFullName,
  getRepos,
  getWeights,
  saveDecision,
  upsertRepo,
} from "./db";
import type { RepoCard } from "./types";

describe("SQLite storage layer (in-memory)", () => {
  it("upserts and retrieves repos cleanly", () => {
    const db = createDb(":memory:");
    const sample: RepoCard = {
      fullName: "vercel/next.js",
      description: "The React Framework",
      stars: 130000,
      language: "TypeScript",
      topics: ["nextjs", "react", "fullstack"],
      url: "https://github.com/vercel/next.js",
    };

    upsertRepo(sample, db);
    expect(getRepos(db)).toHaveLength(1);
    expect(getRepoByFullName("vercel/next.js", db)).toEqual(sample);

    upsertRepo({ ...sample, stars: 135000 }, db);
    expect(getRepos(db)).toHaveLength(1);
    expect(getRepoByFullName("vercel/next.js", db)?.stars).toBe(135000);
    db.close();
  });

  it("saves and retrieves decisions", () => {
    const db = createDb(":memory:");
    saveDecision("vercel/next.js", "yes", "2026-12-05T05:00:00.000Z", db);
    saveDecision("foo/bar", "no", "2026-12-05T05:01:00.000Z", db);

    const decisions = getDecisions(db);
    expect(decisions).toHaveLength(2);
    expect(decisions[0]).toEqual({
      fullName: "foo/bar",
      verdict: "no",
      decidedAt: "2026-12-05T05:01:00.000Z",
    });

    // Update existing decision
    saveDecision("foo/bar", "yes", "2026-12-05T05:02:00.000Z", db);
    const updated = getDecisions(db);
    expect(updated).toHaveLength(2);
    expect(updated[0].verdict).toBe("yes");
    db.close();
  });

  it("bumps and returns normalized keyword weights", () => {
    const db = createDb(":memory:");
    expect(bumpWeight("TypeScript", 1.0, db)).toBe(1.0);
    expect(bumpWeight("typescript", 1.0, db)).toBe(2.0);
    expect(bumpWeight("rust", -0.5, db)).toBe(-0.5);

    const weights = getWeights(db);
    expect(weights).toEqual({
      typescript: 2.0,
      rust: -0.5,
    });
    db.close();
  });
});
