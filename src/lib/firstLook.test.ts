import { describe, expect, it } from "vitest";
import { getFirstLookPaths } from "./firstLook";

describe("getFirstLookPaths", () => {
  it('returns .github/workflows/ and README for "ci/cd 확인해줘"', () => {
    const paths = getFirstLookPaths("ci/cd 확인해줘");
    expect(paths).toContain(".github/workflows/");
    expect(paths.some((p) => p.includes("README"))).toBe(true);
    expect(paths.length).toBeGreaterThanOrEqual(1);
    expect(paths.length).toBeLessThanOrEqual(4);
  });

  it('falls back to README paths for "아무 말"', () => {
    const paths = getFirstLookPaths("아무 말");
    expect(paths.some((p) => p.includes("README"))).toBe(true);
    expect(paths.length).toBeGreaterThanOrEqual(1);
    expect(paths.length).toBeLessThanOrEqual(4);
  });

  it("never returns an empty array for empty string", () => {
    const paths = getFirstLookPaths("");
    expect(paths.length).toBeGreaterThanOrEqual(1);
    expect(paths.some((p) => p.includes("README"))).toBe(true);
  });
});
