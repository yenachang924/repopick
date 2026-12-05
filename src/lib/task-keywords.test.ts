import { describe, expect, it } from "vitest";
import {
  detectPresetId,
  extractKeywordsFromTask,
  TASK_PRESETS,
} from "./task-keywords";

describe("Rule-based task keyword extraction", () => {
  it("extracts keywords from Korean task descriptions without LLM", () => {
    const pdfTask = "내 Next.js 앱에 PDF 표 추출 기능 붙이기";
    const kws = extractKeywordsFromTask(pdfTask);
    expect(kws).toContain("nextjs");
    expect(kws).toContain("pdf");
  });

  it("extracts domain keywords for all 3 presets", () => {
    for (const preset of TASK_PRESETS) {
      const kws = extractKeywordsFromTask(preset.task);
      expect(kws.length).toBeGreaterThan(0);
      expect(detectPresetId(preset.task)).toBe(preset.id);
    }
  });

  it("returns empty array for blank input", () => {
    expect(extractKeywordsFromTask("   ")).toEqual([]);
  });
});
