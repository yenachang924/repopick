"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  Loader2,
  Sparkles,
  Star,
} from "lucide-react";
import { loadState, startDeckSession } from "@/lib/storage";
import { getDomainDeck } from "@/lib/domain-decks";
import { TASK_PRESETS } from "@/lib/task-keywords";
import type { RankedRepoCard } from "@/lib/types";

interface KeywordEntry {
  keyword: string;
  weight: number;
}

interface PicksApiResponse {
  picks: RankedRepoCard[];
  topKeywords: KeywordEntry[];
  stats: {
    totalDecided: number;
    yesCount: number;
    noCount: number;
  };
}

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatDate(iso?: string | null): string {
  if (!iso) return "-";
  return iso.slice(0, 10);
}

function formatElapsed(startedAt: number | null, decidedCount: number): string {
  const elapsedSec =
    startedAt && startedAt > 0
      ? Math.max(1, Math.floor((Date.now() - startedAt) / 1000))
      : 1;
  const minutes = Math.floor(elapsedSec / 60);
  const seconds = elapsedSec % 60;
  return `카드 ${decidedCount}장 · ${minutes}분 ${seconds}초 만에 선별`;
}

export default function PicksPage() {
  const router = useRouter();
  const [data, setData] = useState<PicksApiResponse | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [elapsedLabel, setElapsedLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const state = loadState();
        setTaskTitle(state.task);
        const res = await fetch("/api/picks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state),
        });
        if (!res.ok) {
          setError("레퍼런스 덱을 불러오지 못했습니다.");
          return;
        }
        const json = (await res.json()) as PicksApiResponse;
        setData(json);
        setElapsedLabel(
          formatElapsed(state.startedAt, json.stats.totalDecided)
        );
      } catch {
        setError("네트워크 오류로 레퍼런스 덱을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const buildNotionMarkdown = () => {
    if (!data) return "";
    const heading = taskTitle
      ? `# 레퍼런스 덱: ${taskTitle}`
      : `# 레퍼런스 덱 (${data.picks.length}개)`;

    const kwLine = data.topKeywords
      .map(
        (k) =>
          `\`#${k.keyword} (${k.weight >= 0 ? "+" : ""}${k.weight.toFixed(1)})\``
      )
      .join(" ");

    const tableHeader = [
      "| 리포지토리 | 한 줄 요약 | 채택 근거(매칭 키워드) | Stars | 최근 업데이트 | License |",
      "| :--- | :--- | :--- | ---: | :---: | :---: |",
    ];

    const rows = data.picks.map((r) => {
      const safeDesc = (r.description || "-").replace(/\|/g, "\\|");
      const matched =
        r.matchedKeywords.length > 0
          ? r.matchedKeywords.map((k) => `#${k}`).join(", ")
          : "-";
      return `| [${r.fullName}](${r.url}) | ${safeDesc} | ${matched} | ${formatStars(
        r.stars
      )} | ${formatDate(r.pushedAt)} | ${r.license ?? "-"} |`;
    });

    return [
      heading,
      "",
      elapsedLabel ? `**선별 요약:** ${elapsedLabel}` : "",
      data.topKeywords.length > 0 ? `**키워드 프로필:** ${kwLine}` : "",
      "",
      ...tableHeader,
      ...rows,
    ]
      .filter((line, idx) => (idx !== 2 && idx !== 3) || line !== "")
      .join("\n");
  };

  const handleCopyMarkdown = async () => {
    const md = buildNotionMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("클립보드 복사에 실패했습니다.");
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-400">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-400" />
        <p className="mt-3 text-sm">레퍼런스 덱 불러오는 중...</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-rose-300">
          {error ?? "데이터를 불러오지 못했습니다."}
        </p>
        <button
          type="button"
          onClick={() => {
            const quant = TASK_PRESETS[0];
            startDeckSession(quant.task, quant.keywords, getDomainDeck("quant"));
            router.push("/screen");
          }}
          className="mt-4 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          예시 덱으로 계속하기
        </button>
      </main>
    );
  }

  const maxAbsWeight = Math.max(
    1,
    ...data.topKeywords.map((k) => Math.abs(k.weight))
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      {/* Header with Task Title & Notion Markdown Copy */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
            레퍼런스 덱
          </div>
          <h1 className="mt-1 break-words text-xl font-bold text-white sm:text-2xl">
            {taskTitle || "채택한 GitHub 레퍼런스 비교표"}{" "}
            <span className="text-emerald-400">({data.picks.length})</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {elapsedLabel || `총 ${data.stats.totalDecided}장 검토`} · 채택{" "}
            {data.stats.yesCount}장
          </p>
        </div>

        {data.picks.length > 0 && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyMarkdown()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-200" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Notion용 Markdown 복사
            </button>
            {copied && (
              <span className="text-xs font-semibold text-emerald-400">
                복사됨
              </span>
            )}
          </div>
        )}
      </div>

      {data.picks.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400">
            <FolderGit2 className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-white">
            아직 채택한 레퍼런스가 없습니다
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            플래시카드 화면에서 마음에 드는 리포지토리를 채택하면 비교표와
            Notion용 Markdown이 자동으로 완성됩니다.
          </p>
          <button
            type="button"
            onClick={() => router.push("/screen")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            카드 스크리닝으로 이동
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Desktop Comparison Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-xs text-slate-400">
                    <th className="px-4 py-3 font-semibold">리포지토리</th>
                    <th className="px-4 py-3 font-semibold">한 줄 요약</th>
                    <th className="px-4 py-3 font-semibold">채택 근거 (매칭 키워드)</th>
                    <th className="px-4 py-3 font-semibold">Stars</th>
                    <th className="px-4 py-3 font-semibold">최근 업데이트</th>
                    <th className="px-4 py-3 font-semibold">License</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {data.picks.map((repo) => (
                    <tr
                      key={repo.fullName}
                      className="transition hover:bg-slate-800/30"
                    >
                      <td className="px-4 py-3.5 align-top font-semibold text-white">
                        <a
                          href={repo.url}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-indigo-300"
                        >
                          {repo.fullName}
                          <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                        </a>
                        <div className="mt-1 font-mono text-[11px] text-emerald-400">
                          Score {repo.score.toFixed(1)}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 align-top text-xs leading-relaxed text-slate-300">
                        {repo.description || "-"}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1">
                          {repo.matchedKeywords.length > 0 ? (
                            repo.matchedKeywords.map((kw) => (
                              <span
                                key={kw}
                                className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-200"
                              >
                                #{kw}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">-</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-amber-300">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3" />
                          {formatStars(repo.stars)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-slate-300">
                        {formatDate(repo.pushedAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-slate-300">
                        {repo.license ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {data.picks.map((repo) => (
              <article
                key={repo.fullName}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={repo.url}
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 break-all text-sm font-bold text-white hover:text-indigo-300"
                  >
                    {repo.fullName}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  </a>
                  <span className="shrink-0 font-mono text-xs text-emerald-400">
                    {repo.score.toFixed(1)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {repo.description || "-"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {repo.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-200"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-400">
                  <span className="text-amber-300">★ {formatStars(repo.stars)}</span>
                  <span>업데이트 {formatDate(repo.pushedAt)}</span>
                  <span>{repo.license ?? "라이선스 정보 없음"}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Keyword Profile */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              키워드 프로필 (Top 10)
            </div>
            {data.topKeywords.length === 0 ? (
              <p className="text-xs text-slate-500">
                아직 누적된 키워드 가중치가 없습니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.topKeywords.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((Math.abs(item.weight) / maxAbsWeight) * 100)
                  );
                  const isPositive = item.weight >= 0;
                  return (
                    <div key={item.keyword} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">
                          #{item.keyword}
                        </span>
                        <span
                          className={`font-mono ${
                            isPositive ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {isPositive
                            ? `+${item.weight.toFixed(1)}`
                            : item.weight.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            isPositive
                              ? "bg-gradient-to-r from-indigo-500 to-emerald-400"
                              : "bg-rose-500/80"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
