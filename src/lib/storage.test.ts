import { describe, expect, it } from "vitest";
import {
  clearState,
  createEmptyState,
  loadDeckHistory,
  loadState,
  recordDecisionInState,
  saveDeckToHistory,
  saveState,
  seedKeywordsInState,
  upsertReposInState,
  type StorageLike,
} from "./storage";
import type { RepoCard } from "./types";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const sampleRepo: RepoCard = {
  fullName: "vercel/next.js",
  description: "The React Framework",
  stars: 130000,
  language: "TypeScript",
  topics: ["nextjs", "react"],
  url: "https://github.com/vercel/next.js",
};

describe("Browser localStorage state layer", () => {
  it("persists decisions and keyword weights across reloads", () => {
    const store = createMemoryStorage();
    let state = createEmptyState();
    state = seedKeywordsInState(state, ["NextJS", "typescript"]);
    state = upsertReposInState(state, [sampleRepo]);
    state = recordDecisionInState(
      state,
      sampleRepo,
      "yes",
      "2026-12-05T06:00:00.000Z"
    );
    saveState(state, store);

    const reloaded = loadState(store);
    expect(reloaded.repos).toHaveLength(1);
    expect(reloaded.decisions).toEqual([
      {
        fullName: "vercel/next.js",
        verdict: "yes",
        decidedAt: "2026-12-05T06:00:00.000Z",
      },
    ]);
    expect(reloaded.weights).toEqual({
      nextjs: 2.0,
      typescript: 2.0,
      react: 1.0,
    });
  });

  it("updates existing repo without duplicating and clears cleanly", () => {
    const store = createMemoryStorage();
    let state = upsertReposInState(createEmptyState(), [sampleRepo]);
    state = upsertReposInState(state, [{ ...sampleRepo, stars: 135000 }]);
    saveState(state, store);

    expect(loadState(store).repos).toHaveLength(1);
    expect(loadState(store).repos[0].stars).toBe(135000);

    clearState(store);
    expect(loadState(store)).toEqual(createEmptyState());
  });

  it("saves up to 10 recent reference decks in localStorage without duplicates", () => {
    const store = createMemoryStorage();
    for (let i = 1; i <= 12; i++) {
      saveDeckToHistory(
        `과제 ${i}`,
        [
          {
            ...sampleRepo,
            score: 2.0,
            matchedKeywords: ["nextjs"],
          },
        ],
        "2026-12-05",
        store
      );
    }
    const history = loadDeckHistory(store);
    expect(history).toHaveLength(10);
    expect(history[0].task).toBe("과제 12");
  });
});
