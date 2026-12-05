import { describe, expect, it } from "vitest";
import { getFirstReadPlaces } from "./first-reads";

describe("getFirstReadPlaces", () => {
  it("picks up to 3 links from README headings and examples/docs/tutorials dirs", () => {
    const places = getFirstReadPlaces({
      url: "https://github.com/acme/quant-lib",
      readmeHeadings: [
        "Overview",
        "Quick Start",
        "Installation",
        "Usage",
        "License",
      ],
      rootDirs: ["src", "examples", "docs", "tutorials"],
    });

    expect(places).toHaveLength(3);
    expect(places[0]).toEqual({
      label: "README · Quick Start",
      url: "https://github.com/acme/quant-lib#quick-start",
      kind: "readme",
    });
    expect(places[1].url).toBe("https://github.com/acme/quant-lib#installation");
    expect(places[2].url).toBe("https://github.com/acme/quant-lib#usage");
  });

  it("includes examples/docs/tutorials dirs when README headings are fewer than 3", () => {
    const places = getFirstReadPlaces({
      url: "https://github.com/acme/demo",
      readmeHeadings: ["Getting Started"],
      rootDirs: ["src", "examples", "docs"],
    });

    expect(places).toHaveLength(3);
    expect(places[1]).toEqual({
      label: "examples/ 디렉터리",
      url: "https://github.com/acme/demo/tree/HEAD/examples",
      kind: "dir",
    });
    expect(places[2].label).toBe("docs/ 디렉터리");
  });

  it("returns empty array when no heading or directory data exists", () => {
    expect(
      getFirstReadPlaces({
        url: "https://github.com/acme/empty",
        readmeHeadings: [],
        rootDirs: [],
      })
    ).toEqual([]);
  });
});
