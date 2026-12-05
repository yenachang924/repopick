export type Verdict = "yes" | "no";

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
}

export interface Decision {
  fullName: string;
  verdict: Verdict;
  decidedAt: string;
}

export type KeywordWeights = Record<string, number>;

export interface RankedRepoCard extends RepoCard {
  score: number;
  matchedKeywords: string[];
}

export interface AppStorageState {
  task: string;
  repos: RepoCard[];
  decisions: Decision[];
  weights: KeywordWeights;
  startedAt: number | null;
}
