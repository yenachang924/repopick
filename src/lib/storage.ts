import { applyDecision } from "./scoring";
import type {
  AppStorageState,
  Decision,
  KeywordWeights,
  RepoCard,
  Verdict,
} from "./types";

import type { SharedPickItem } from "./share";

export const STORAGE_KEY = "repopick_state_v1";
export const HISTORY_STORAGE_KEY = "repopick_deck_history_v1";

export interface DeckHistoryItem {
  id: string;
  task: string;
  picks: SharedPickItem[];
  savedAt: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createEmptyState(): AppStorageState {
  return {
    task: "",
    mode: "task",
    repos: [],
    decisions: [],
    weights: {},
    startedAt: null,
  };
}

export function loadState(storage?: StorageLike | null): AppStorageState {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return createEmptyState();

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<AppStorageState>;
    return {
      task: typeof parsed.task === "string" ? parsed.task : "",
      mode: parsed.mode === "verify" ? "verify" : "task",
      repos: Array.isArray(parsed.repos) ? parsed.repos : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      weights:
        parsed.weights && typeof parsed.weights === "object"
          ? parsed.weights
          : {},
      startedAt: typeof parsed.startedAt === "number" ? parsed.startedAt : null,
    };
  } catch {
    return createEmptyState();
  }
}

export function saveState(
  state: AppStorageState,
  storage?: StorageLike | null
): AppStorageState {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }
  return state;
}

export function clearState(storage?: StorageLike | null): void {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (store) {
    store.removeItem(STORAGE_KEY);
  }
}

export function upsertReposInState(
  state: AppStorageState,
  incoming: RepoCard[]
): AppStorageState {
  const map = new Map<string, RepoCard>();
  for (const r of state.repos) {
    map.set(r.fullName, r);
  }
  for (const r of incoming) {
    map.set(r.fullName, r);
  }
  return {
    ...state,
    repos: [...map.values()],
  };
}

export function seedKeywordsInState(
  state: AppStorageState,
  keywords: string[]
): AppStorageState {
  const weights: KeywordWeights = { ...state.weights };
  for (const raw of keywords) {
    const kw = raw.trim().toLowerCase();
    if (!kw) continue;
    weights[kw] = Number(((weights[kw] ?? 0) + 1.0).toFixed(4));
  }
  return { ...state, weights };
}

export function startDeckSession(
  task: string,
  keywords: string[],
  repos: RepoCard[],
  storage?: StorageLike | null,
  mode: "task" | "verify" = "task"
): AppStorageState {
  const base = createEmptyState();
  const withKeywords = seedKeywordsInState(base, keywords);
  const next: AppStorageState = {
    ...withKeywords,
    task: task.trim(),
    mode,
    repos,
    startedAt: Date.now(),
  };
  return saveState(next, storage);
}

export function recordDecisionInState(
  state: AppStorageState,
  repo: RepoCard,
  verdict: Verdict,
  decidedAt: string = new Date().toISOString(),
  memo?: string
): AppStorageState {
  const filtered = state.decisions.filter((d) => d.fullName !== repo.fullName);
  const cleanedMemo = memo?.trim();
  const nextDecision: Decision = {
    fullName: repo.fullName,
    verdict,
    decidedAt,
    ...(cleanedMemo ? { memo: cleanedMemo } : {}),
  };
  const nextWeights = applyDecision(repo, verdict, state.weights);
  return {
    ...state,
    decisions: [nextDecision, ...filtered],
    weights: nextWeights,
  };
}

export function loadDeckHistory(
  storage?: StorageLike | null
): DeckHistoryItem[] {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeckHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveDeckToHistory(
  task: string,
  picks: SharedPickItem[],
  savedAt: string = new Date().toISOString().slice(0, 10),
  storage?: StorageLike | null
): DeckHistoryItem[] {
  if (picks.length === 0) return loadDeckHistory(storage);
  const store = storage === undefined ? getDefaultStorage() : storage;
  const existing = loadDeckHistory(store);
  const cleanTask = task.trim() || "레퍼런스 덱";
  const key = `${cleanTask}::${picks.map((p) => p.fullName).join(",")}`;

  const filtered = existing.filter(
    (item) =>
      `${item.task}::${item.picks.map((p) => p.fullName).join(",")}` !== key
  );

  const entry: DeckHistoryItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    task: cleanTask,
    picks,
    savedAt,
  };

  const next = [entry, ...filtered].slice(0, 10);
  if (store) {
    try {
      store.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}
