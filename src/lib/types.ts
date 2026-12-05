export type Verdict = "yes" | "hold" | "no";

export interface RepoCard {
  fullName: string;
  description: string;
  stars: number;
  language: string | null;
  topics: string[];
  url: string;
  pushedAt?: string | null;
  license?: string | null;
  archived?: boolean;
  missing?: boolean;
  snapshotDate?: string | null;
  contributorsCount?: number | null;
  readmeHeadings?: string[];
  rootDirs?: string[];
}

export interface Decision {
  fullName: string;
  verdict: Verdict;
  decidedAt: string;
  memo?: string;
}

export type KeywordWeights = Record<string, number>;

export interface RankedRepoCard extends RepoCard {
  score: number;
  matchedKeywords: string[];
}

export interface AppStorageState {
  task: string;
  mode?: "task" | "verify";
  repos: RepoCard[];
  decisions: Decision[];
  weights: KeywordWeights;
  startedAt: number | null;
}
