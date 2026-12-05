"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import {
  loadState,
  recordDecisionInState,
  saveState,
  upsertReposInState,
} from "@/lib/storage";
import type { RankedRepoCard, Verdict } from "@/lib/types";

interface CardsApiResponse {
  cards: RankedRepoCard[];
  decidedCount: number;
  remainingCount: number;
}

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export default function ScreenPage() {
  const [cards, setCards] = useState<RankedRepoCard[]>([]);
  const [decidedCount, setDecidedCount] = useState(0);
  const [remainingCount, setRemainingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBatch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const state = loadState();
      const decidedNames = state.decisions.map((d) => d.fullName);

      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repos: state.repos.length > 0 ? state.repos : undefined,
          weights: state.weights,
          decided: decidedNames,
          limit: 10,
        }),
      });
      if (!res.ok) {
        setError("카드를 불러오지 못했습니다.");
        return;
      }
      const data = (await res.json()) as CardsApiResponse;
      if (state.repos.length === 0 && data.cards.length > 0) {
        saveState(upsertReposInState(state, data.cards));
      }
      setCards(data.cards);
      setDecidedCount(data.decidedCount);
      setRemainingCount(data.remainingCount);
    } catch {
      setError("네트워크 오류로 카드를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBatch();
  }, [fetchBatch]);

  const currentCard = cards[0] ?? null;

  const handleDecision = useCallback(
    async (verdict: Verdict) => {
      if (!currentCard || submitting) return;
      setSubmitting(true);
      setError(null);

      try {
        const current = loadState();
        const nextState = recordDecisionInState(current, currentCard, verdict);
        saveState(nextState);

        setDecidedCount(nextState.decisions.length);
        setRemainingCount((prev) => Math.max(0, prev - 1));

        const rest = cards.slice(1);
        if (rest.length === 0) {
          setCards([]);
          await fetchBatch();
        } else {
          setCards(rest);
        }
      } catch {
        setError("결정 저장 중 오류가 발생했습니다.");
      } finally {
        setSubmitting(false);
      }
    },
    [cards, currentCard, fetchBatch, submitting]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleDecision("yes");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleDecision("no");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDecision]);

  const matchedSet = new Set(currentCard?.matchedKeywords ?? []);
  const allChips = currentCard
    ? [
        ...currentCard.topics.map((t) => t.toLowerCase()),
        ...(currentCard.language &&
        !currentCard.topics
          .map((t) => t.toLowerCase())
          .includes(currentCard.language.toLowerCase())
          ? [currentCard.language.toLowerCase()]
          : []),
      ]
    : [];

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm">
        <div className="flex items-center gap-3 text-slate-300">
          <span>
            결정한 카드:{" "}
            <strong className="text-indigo-300">{decidedCount}장</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-xs text-slate-400">
            남은 후보 {remainingCount}개
          </span>
        </div>
        <Link
          href="/picks"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
        >
          추천 결과 보기 (/picks)
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 py-20 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
          <p className="mt-3 text-sm">개인화 카드 불러오는 중...</p>
        </div>
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <Check className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white">
            더 이상 스크리닝할 카드가 없습니다
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            지금까지 {decidedCount}장의 카드를 스크리닝했습니다. 개인화된 추천
            목록과 키워드 프로필을 확인해보세요.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/picks"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              추천 목록 보기 (/picks)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500"
            >
              새 키워드 추가하기
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-900 to-[#0d1320] p-6 shadow-2xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              {currentCard.matchedKeywords.length > 0
                ? `매칭 키워드 ${currentCard.matchedKeywords.length}개`
                : "새로운 후보 탐색"}
            </div>
            <span className="font-mono text-xs text-slate-400">
              Score {currentCard.score.toFixed(1)}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h1 className="break-all text-2xl font-bold tracking-tight text-white">
              {currentCard.fullName}
            </h1>
            <a
              href={currentCard.url}
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
            >
              GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-400/20" />
              {formatStars(currentCard.stars)}
            </span>
            {currentCard.language && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                {currentCard.language}
              </span>
            )}
          </div>

          <p className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-200">
            {currentCard.description || "설명이 없는 리포지토리입니다."}
          </p>

          <div className="mt-5">
            <div className="mb-2 text-[11px] font-medium text-slate-400">
              키워드 (강조된 태그는 내 선호 프로필과 매칭됨)
            </div>
            <div className="flex flex-wrap gap-2">
              {allChips.length > 0 ? (
                allChips.map((kw) => {
                  const matched = matchedSet.has(kw);
                  return (
                    <span
                      key={kw}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        matched
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-sm shadow-emerald-500/15"
                          : "border-slate-700 bg-slate-800/80 text-slate-300"
                      }`}
                    >
                      #{kw}
                    </span>
                  );
                })
              ) : (
                <span className="text-xs text-slate-500">키워드 없음</span>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDecision("no")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 py-3.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-100 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
              No (←)
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDecision("yes")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/20 py-3.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/30 hover:text-white disabled:opacity-50"
            >
              <Check className="h-5 w-5" />
              Yes (→)
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-slate-500">
            키보드 좌우 화살표 키(← No / → Yes)로 빠르게 넘길 수 있습니다.
          </p>
        </div>
      )}
    </main>
  );
}
