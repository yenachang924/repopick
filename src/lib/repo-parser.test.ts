import { describe, expect, it } from "vitest";
import { extractRepoFullNames } from "./repo-parser";

describe("extractRepoFullNames", () => {
  it("extracts owner/repo and github.com URLs without duplicates", () => {
    const input = `
      AI 추천 목록:
      1. microsoft/qlib
      2. https://github.com/kernc/backtesting.py
      3. github.com/quantopian/zipline.git
      4. 중복: MICROSOFT/qlib
      5. 없는 레포: ghost-ai/hallucinated-quant-lib
    `;

    expect(extractRepoFullNames(input)).toEqual([
      "kernc/backtesting.py",
      "quantopian/zipline",
      "microsoft/qlib",
      "ghost-ai/hallucinated-quant-lib",
    ]);
  });

  it("handles comma-separated inputs and empty text", () => {
    expect(
      extractRepoFullNames("fastapi/fastapi, nestjs/nest")
    ).toEqual(["fastapi/fastapi", "nestjs/nest"]);
    expect(extractRepoFullNames("   ")).toEqual([]);
  });
});
