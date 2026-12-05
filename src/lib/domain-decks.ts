import domainDecks from "./fixtures/domain-decks.json";
import type { RepoCard } from "./types";

export type DomainKey = "quant" | "backend" | "viz";

export function getDomainDeck(domain: DomainKey): RepoCard[] {
  const decks = domainDecks as Record<DomainKey, RepoCard[]>;
  return (decks[domain] ?? []).map((r) => ({
    ...r,
    topics: [...r.topics],
  }));
}
