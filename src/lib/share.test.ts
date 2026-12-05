import { describe, expect, it } from "vitest";
import { decodeSharedDeck, encodeSharedDeck } from "./share";

describe("URL share link encoding/decoding", () => {
  it("round-trips Korean task title, picks, and memo cleanly", () => {
    const payload = {
      task: "논문 속 팩터 전략을 백테스트할 파이썬 레퍼런스 찾기",
      picks: [
        {
          fullName: "microsoft/qlib",
          description: "AI-oriented quant investment platform",
          stars: 50000,
          language: "Python",
          topics: ["quant", "finance"],
          url: "https://github.com/microsoft/qlib",
          pushedAt: "2026-12-01T00:00:00Z",
          license: "MIT",
          score: 3.0,
          matchedKeywords: ["quant", "python"],
          memo: "팩터 예제 코드가 잘 정리됨",
        },
      ],
    };

    const encoded = encodeSharedDeck(payload);
    expect(encoded.length).toBeGreaterThan(10);
    const decoded = decodeSharedDeck(encoded);
    expect(decoded).toEqual(payload);
  });

  it("returns null for malformed input", () => {
    expect(decodeSharedDeck("!!!invalid!!!")).toBeNull();
  });
});
