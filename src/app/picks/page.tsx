"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
import { loadState } from "@/lib/storage";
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

export default function PicksPage() {
  const [data, setData] = useState<PicksApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const state = loadState();
        const res = await fetch("/api/picks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state),
        });
        if (!res.ok) {
          setError("추천 목록을 불러오지 못했습니다.");
          return;
        }
        const json = (await res.json()) as PicksApiResponse;
        setData(json);
      } catch {
        setError("네트워크 오류로 추천 목록을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const buildMarkdown = () => {
    if (!data) return "";
    const kwLine = data.topKeywords
      .map(
        (k) =>
          `\`#${k.keyword} (${k.weight >= 0 ? "+" : ""}${k.weight.toFixed(1)})\``
      )
      .join(" ");

    const lines = [
      `# My RepoPick Recommendations (${data.picks.length})`,
      "",
      data.topKeywords.length > 0 ? `**Keyword Profile:** ${kwLine}` : "",
      "",
      ...data.picks.map(
        (r, i) =>
          `${i + 1}. **[${r.fullName}](${r.url})** (Score: ${r.score.toFixed(
            1
          )} · ★ ${formatStars(r.stars)}${
            r.language ? ` · ${r.language}` : ""
          }) — ${r.description || "No description"}`
      ),
    ];
    return lines.filter((l, idx) => idx !== 2 || l !== "").join("\n");
  };

  const handleCopyMarkdown = async () => {
    const md = buildMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("클립보드 복사에 실패했습니다.");
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-400">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-400" />
        <p className="mt-3 text-sm">개인화 추천 목록 불러오는 중...</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-rose-300">
          {error ?? "데이터를 불러오지 못했습니다."}
        </p>
      </main>
    );
  }

  const maxAbsWeight = Math.max(
    1,
    ...data.topKeywords.map((k) => Math.abs(k.weight))
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            개인화 Git Repo 추천 목록{" "}
            <span className="text-emerald-400">({data.picks.length})</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            총 {data.stats.totalDecided}장 스크리닝 · Yes {data.stats.yesCount} ·
            No {data.stats.noCount}
          </p>
        </div>
        {data.picks.length > 0 && (
          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400 sm:self-auto"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-200" />
                Markdown 복사됨
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Markdown 복사
              </>
            )}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8">
          {data.picks.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                <FolderGit2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-white">
                아직 Yes로 선택한 리포지토리가 없습니다
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                카드 스크리닝 화면에서 관심 있는 Git Repo에 Yes를 누르면 점수
                순으로 이곳에 정리됩니다.
              </p>
              <Link
                href="/screen"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                카드 스크리닝하러 가기
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {data.picks.map((repo, idx) => (
                <article
                  key={repo.fullName}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">
                          #{idx + 1}
                        </span>
                        <a
                          href={repo.url}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-base font-bold text-white hover:text-indigo-300"
                        >
                          {repo.fullName}
                          <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                        </a>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Star className="h-3 w-3" />
                          {formatStars(repo.stars)}
                        </span>
                        {repo.language && <span>{repo.language}</span>}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
                      Score {repo.score.toFixed(1)}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {repo.description || "설명이 없는 리포지토리입니다."}
                  </p>

                  {repo.topics.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {repo.topics.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          #{t.toLowerCase()}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              키워드 프로필 (Top 10)
            </div>

            {data.topKeywords.length === 0 ? (
              <p className="text-xs text-slate-500">
                아직 누적된 키워드 가중치가 없습니다.
              </p>
            ) : (
              <div className="space-y-3">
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
          </div>
        </aside>
      </div>
    </main>
  );
}
