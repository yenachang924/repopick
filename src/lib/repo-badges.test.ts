import { describe, expect, it } from "vitest";
import {
  getLicenseBadge,
  isStaleOrArchived,
  summarizeVerification,
} from "./repo-badges";

describe("Repository maintenance and license badges", () => {
  it("flags archived repos or repos not pushed in >= 1 year as stale", () => {
    const now = Date.parse("2026-12-05T00:00:00Z");
    expect(isStaleOrArchived({ archived: true, pushedAt: "2026-12-01T00:00:00Z" }, now)).toBe(true);
    expect(isStaleOrArchived({ archived: false, pushedAt: "2025-11-01T00:00:00Z" }, now)).toBe(true);
    expect(isStaleOrArchived({ archived: false, pushedAt: "2026-10-01T00:00:00Z" }, now)).toBe(false);
  });

  it("classifies MIT/Apache-2.0/BSD, GPL/AGPL, and missing licenses", () => {
    expect(getLicenseBadge("MIT").label).toBe("업무 사용 무난");
    expect(getLicenseBadge("Apache-2.0").label).toBe("업무 사용 무난");
    expect(getLicenseBadge("BSD-3-Clause").label).toBe("업무 사용 무난");
    expect(getLicenseBadge("GPL-3.0").label).toBe("라이선스 확인 필요");
    expect(getLicenseBadge("AGPL-3.0").label).toBe("라이선스 확인 필요");
    expect(getLicenseBadge(null).label).toBe("라이선스 없음");
    expect(getLicenseBadge("NOASSERTION").label).toBe("라이선스 없음");
  });

  it("summarizes verification counts into exact banner text", () => {
    const now = Date.parse("2026-12-05T00:00:00Z");
    const summary = summarizeVerification(
      [
        { missing: false, archived: false, pushedAt: "2026-11-01T00:00:00Z" },
        { missing: false, archived: true, pushedAt: "2026-11-01T00:00:00Z" },
        { missing: true, archived: false, pushedAt: null },
      ],
      now
    );
    expect(summary.text).toBe("3개 중 사용 가능 1 · 관리 중단 1 · 존재하지 않음 1");
  });
});
