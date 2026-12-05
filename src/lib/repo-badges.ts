import type { RepoCard } from "./types";

export interface LicenseBadge {
  label: "업무 사용 무난" | "라이선스 확인 필요" | "라이선스 없음";
  tone: "safe" | "warn" | "neutral";
}

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function isStaleOrArchived(
  repo: Pick<RepoCard, "archived" | "pushedAt">,
  nowMs: number = Date.now()
): boolean {
  if (repo.archived) return true;
  if (!repo.pushedAt) return false;
  const pushedMs = Date.parse(repo.pushedAt);
  if (Number.isNaN(pushedMs)) return false;
  return nowMs - pushedMs >= ONE_YEAR_MS;
}

export function getLicenseBadge(license?: string | null): LicenseBadge {
  const raw = (license ?? "").trim();
  if (!raw || raw.toUpperCase() === "NOASSERTION") {
    return { label: "라이선스 없음", tone: "neutral" };
  }
  const upper = raw.toUpperCase();
  if (upper.includes("GPL")) {
    return { label: "라이선스 확인 필요", tone: "warn" };
  }
  if (
    upper === "MIT" ||
    upper.startsWith("MIT-") ||
    upper.startsWith("APACHE-2") ||
    upper.startsWith("BSD")
  ) {
    return { label: "업무 사용 무난", tone: "safe" };
  }
  return { label: "라이선스 확인 필요", tone: "warn" };
}

export interface VerificationSummary {
  total: number;
  usable: number;
  stale: number;
  missing: number;
  text: string;
}

export function summarizeVerification(
  repos: Pick<RepoCard, "missing" | "archived" | "pushedAt">[],
  nowMs: number = Date.now()
): VerificationSummary {
  let missing = 0;
  let stale = 0;
  for (const r of repos) {
    if (r.missing) {
      missing++;
    } else if (isStaleOrArchived(r, nowMs)) {
      stale++;
    }
  }
  const total = repos.length;
  const usable = Math.max(0, total - missing - stale);
  return {
    total,
    usable,
    stale,
    missing,
    text: `${total}개 중 사용 가능 ${usable} · 관리 중단 ${stale} · 존재하지 않음 ${missing}`,
  };
}
