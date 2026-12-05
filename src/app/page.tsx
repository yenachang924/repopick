"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, History, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import fixtureRepos from "@/lib/fixtures/repos.json";
import { getDomainDeck } from "@/lib/domain-decks";
import { extractRepoFullNames } from "@/lib/repo-parser";
import { encodeSharedDeck } from "@/lib/share";
import {
  loadDeckHistory,
  startDeckSession,
  type DeckHistoryItem,
} from "@/lib/storage";
import {
  detectPresetId,
  extractKeywordsFromTask,
  TASK_PRESETS,
  type TaskPreset,
} from "@/lib/task-keywords";
import type { RepoCard } from "@/lib/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [taskInput, setTaskInput] = useState("");
  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<DeckHistoryItem[]>([]);

  useEffect(() => {
    setHistory(loadDeckHistory());
  }, []);

  const extractedKeywords = extractKeywordsFromTask(taskInput);
  const isEmpty = taskInput.trim().length === 0;

  const handleInstantQuantDemo = () => {
    const quantPreset = TASK_PRESETS[0];
    const quantRepos = getDomainDeck("quant");
    startDeckSession(
      quantPreset.task,
      quantPreset.keywords,
      quantRepos.length > 0 ? quantRepos : (fixtureRepos as RepoCard[])
    );
    router.push("/screen");
  };

  const handleSelectPreset = (preset: TaskPreset) => {
    setTaskInput(preset.task);
    setError(null);
  };

  const handleVerifyFixtureDemo = () => {
    const quant = getDomainDeck("quant").slice(0, 4);
    const missingFake: RepoCard[] = [
      {
        fullName: "ghost-quant/auto-alpha-999",
        description:
          "GitHub에서 찾을 수 없는 리포지토리입니다. AI 환각이거나 삭제된 저장소일 수 있습니다.",
        stars: 0,
        language: null,
        topics: [],
        url: "https://github.com/ghost-quant/auto-alpha-999",
        pushedAt: null,
        license: null,
        archived: false,
        missing: true,
      },
      {
        fullName: "ai-hallucination/super-backtester-pro",
        description:
          "GitHub에서 찾을 수 없는 리포지토리입니다. AI 환각이거나 삭제된 저장소일 수 있습니다.",
        stars: 0,
        language: null,
        topics: [],
        url: "https://github.com/ai-hallucination/super-backtester-pro",
        pushedAt: null,
        license: null,
        archived: false,
        missing: true,
      },
    ];
    startDeckSession(
      "AI 추천 목록 실존·관리 상태 검증 예시",
      ["quant", "python", "backtesting"],
      [missingFake[0], ...quant, missingFake[1]],
      undefined,
      "verify"
    );
    router.push("/screen");
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    const names = extractRepoFullNames(verifyInput);
    if (names.length === 0) {
      setVerifyError(
        "owner/repo 형식이나 github.com URL을 1개 이상 붙여넣어 주세요."
      );
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: verifyInput }),
      });
      const data = (await res.json()) as { error?: string; repos?: RepoCard[] };
      if (!res.ok || !data.repos) {
        setVerifyError(data.error ?? "목록 검증 중 오류가 발생했습니다.");
        return;
      }
      startDeckSession(
        `붙여넣은 추천 목록 검증 (${data.repos.length}개)`,
        ["verify"],
        data.repos,
        undefined,
        "verify"
      );
      router.push("/screen");
    } catch {
      setVerifyError("네트워크 오류가 발생했습니다. 예시 목록으로 체험해보세요.");
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isEmpty) return;

    const keywords = extractedKeywords;
    const matchedPreset = detectPresetId(taskInput);
    const presetExact = TASK_PRESETS.find((p) => p.task === taskInput.trim());
    if (presetExact) {
      const domainRepos = getDomainDeck(presetExact.id);
      if (domainRepos.length > 0) {
        startDeckSession(presetExact.task, presetExact.keywords, domainRepos);
        router.push("/screen");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords }),
      });

      const data = (await res.json()) as {
        error?: string;
        keywords?: string[];
        repos?: RepoCard[];
      };

      if (!res.ok) {
        setError(data.error ?? "레포지토리 검색 중 오류가 발생했습니다.");
        return;
      }

      const fallbackRepos = matchedPreset
        ? getDomainDeck(matchedPreset)
        : (fixtureRepos as RepoCard[]);

      startDeckSession(
        taskInput.trim(),
        data.keywords ?? keywords,
        data.repos && data.repos.length > 0 ? data.repos : fallbackRepos
      );
      router.push("/screen");
    } catch {
      setError("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          연구·공부용 GitHub 레퍼런스 플래시카드
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          지금 하려는 과제에 맞는{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
            Git 레퍼런스만 골라내세요
          </span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          과제를 입력하면 핵심 키워드를 자동 추출해 GitHub 리포지토리를 카드로
          정리해드립니다.
        </p>

        {/* First interactive element on / */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleInstantQuantDemo}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            예시 과제로 체험하기
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-2 text-xs text-slate-500">
            외부 API 호출 없이 퀀트 리서치 예시 덱으로 바로 시작합니다.
          </p>
        </div>
      </div>

      {/* Preset Buttons */}
      <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {TASK_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={loading}
            onClick={() => handleSelectPreset(preset)}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900"
          >
            <div className="text-xs font-bold text-indigo-300">
              {preset.label}
            </div>
            <div className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
              {preset.task}
            </div>
          </button>
        ))}
      </div>

      {/* Task Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl"
      >
        <label
          htmlFor="task-textarea"
          className="block text-sm font-semibold text-slate-200"
        >
          지금 하려는 과제 또는 공부 주제
        </label>
        <textarea
          id="task-textarea"
          rows={3}
          value={taskInput}
          onChange={(e) => {
            setTaskInput(e.target.value);
            if (error) setError(null);
          }}
          placeholder="예: 내 Next.js 앱에 PDF 표 추출 기능 붙이기"
          disabled={loading}
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
        />

        {isEmpty ? (
          <p className="mt-2 text-xs text-amber-300/90">
            과제를 입력하거나 위 프리셋 버튼을 선택해주세요.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">추출 키워드:</span>
            {extractedKeywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs text-indigo-200"
              >
                #{kw}
              </span>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 space-y-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={handleInstantQuantDemo}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              예시 덱으로 계속하기
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={isEmpty || loading}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              GitHub 리포지토리 찾는 중...
            </>
          ) : (
            <>
              카드 덱 만들기
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Pasted Repo List Verification Mode (US-021) */}
      <form
        onSubmit={handleVerifySubmit}
        className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          AI·블로그 추천 목록 실존 검증
        </div>
        <p className="mt-1 text-xs text-slate-400">
          ChatGPT나 블로그가 추천한 레포 목록을 붙여넣으면 실제 존재 여부와 관리
          중단 상태를 확인해 플래시카드 덱으로 만들어줍니다.
        </p>

        <textarea
          rows={3}
          value={verifyInput}
          onChange={(e) => {
            setVerifyInput(e.target.value);
            if (verifyError) setVerifyError(null);
          }}
          placeholder="AI나 블로그가 추천한 레포 목록을 붙여넣으세요 (예: microsoft/qlib, github.com/kernc/backtesting.py)"
          disabled={verifying}
          className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
        />

        {verifyError && (
          <div
            role="alert"
            className="mt-3 space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <div>{verifyError}</div>
            <button
              type="button"
              onClick={handleVerifyFixtureDemo}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              예시 덱으로 계속하기
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="submit"
            disabled={verifying || verifyInput.trim().length === 0}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {verifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                GitHub 실존 여부 확인 중...
              </>
            ) : (
              "붙여넣은 목록 검증하기"
            )}
          </button>
          <button
            type="button"
            disabled={verifying}
            onClick={handleVerifyFixtureDemo}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-white"
          >
            예시 목록으로 검증해보기
          </button>
        </div>
      </form>

      {/* Recent Reference Decks (US-027) */}
      {history.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <History className="h-4 w-4 text-indigo-400" />
            최근 레퍼런스 덱
          </div>
          <ul className="divide-y divide-slate-800/80">
            {history.map((item) => {
              const encoded = encodeSharedDeck({
                task: item.task,
                picks: item.picks,
              });
              return (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <a
                    href={`/picks#share=${encoded}`}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-100">
                        {item.task}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        채택 {item.picks.length}개 · {item.savedAt}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
