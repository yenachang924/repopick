import type { RankedRepoCard } from "./types";

export interface SharedPickItem extends RankedRepoCard {
  memo?: string;
}

export interface SharedDeckPayload {
  task: string;
  picks: SharedPickItem[];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  let b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  if (typeof atob === "function") {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, "base64").toString("utf-8");
}

export function encodeSharedDeck(payload: SharedDeckPayload): string {
  const compact: SharedDeckPayload = {
    task: payload.task,
    picks: payload.picks.map((p) => ({
      fullName: p.fullName,
      description: p.description.slice(0, 140),
      stars: p.stars,
      language: p.language,
      topics: p.topics.slice(0, 5),
      url: p.url,
      pushedAt: p.pushedAt ?? null,
      license: p.license ?? null,
      score: p.score,
      matchedKeywords: p.matchedKeywords.slice(0, 5),
      ...(p.memo ? { memo: p.memo } : {}),
    })),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeSharedDeck(encoded: string): SharedDeckPayload | null {
  try {
    const json = fromBase64Url(encoded.trim());
    const parsed = JSON.parse(json) as Partial<SharedDeckPayload>;
    if (!parsed || !Array.isArray(parsed.picks)) return null;
    return {
      task: typeof parsed.task === "string" ? parsed.task : "",
      picks: parsed.picks as SharedPickItem[],
    };
  } catch {
    return null;
  }
}
