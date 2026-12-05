"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock,
  Loader2,
  RotateCw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import {
  loadState,
  recordDecisionInState,
  saveState,
  startDeckSession,
  upsertReposInState,
} from "@/lib/storage";
import { getDomainDeck } from "@/lib/domain-decks";
import { TASK_PRESETS } from "@/lib/task-keywords";
import { matchedKeywordsOf, rankRepos, scoreRepo } from "@/lib/scoring";
import {
  getLicenseBadge,
  isStaleOrArchived,
  summarizeVerification,
} from "@/lib/repo-badges";
import { getFirstReadPlaces } from "@/lib/first-reads";
import { getFirstLookPaths } from "@/lib/firstLook";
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

function formatDate(iso?: string | null): string {
  if (!iso) return "정보 없음";
  return iso.slice(0, 10);
}

export default function ScreenPage() {
  const router = useRouter();
  const [cards, setCards] = useState<RankedRepoCard[]>([]);
  const [task, setTask] = useState("");
  const [verifySummary, setVerifySummary] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [decidedCount, setDecidedCount] = useState(0);
  const [yesCount, setYesCount] = useState(0);
  const [holdCount, setHoldCount] = useState(0);
  const [round, setRound] = useState<1 | 2>(1);
  const [round2Total, setRound2Total] = useState(0);
  const [round2Done, setRound2Done] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [adoptMemo, setAdoptMemo] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flyOutDir, setFlyOutDir] = useState<"left" | "right" | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [fadingSwipeHint, setFadingSwipeHint] = useState(false);

  const cardRef = useRef<HTMLElement | null>(null);
  const swipeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hintCheckedRef = useRef(false);
  const pointerStateRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    width: number;
    moved: boolean;
  } | null>(null);

  const isBusy = submitting || flyOutDir !== null;

  const dismissSwipeHint = useCallback(() => {
    for (const t of hintTimersRef.current) clearTimeout(t);
    hintTimersRef.current = [];
    setShowSwipeHint(false);
    setFadingSwipeHint(false);
  }, []);

  useEffect(() => {
    return () => {
      if (swipeTimerRef.current) clearTimeout(swipeTimerRef.current);
      for (const t of hintTimersRef.current) clearTimeout(t);
      hintTimersRef.current = [];
    };
  }, []);

  const prefersReducedMotion = (): boolean => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return target.closest("a, button, input, textarea") !== null;
  };

  const syncCountsFromState = useCallback(() => {
    const st = loadState();
    setDecidedCount(st.decisions.length);
    setYesCount(st.decisions.filter((d) => d.verdict === "yes").length);
    setHoldCount(st.decisions.filter((d) => d.verdict === "hold").length);
    return st;
  }, []);

  const fetchBatch = useCallback(async () => {
    setLoading(true);
    setError(null);
    setFlipped(false);
    try {
      const state = syncCountsFromState();
      setTask(state.task);
      setVerifySummary(
        state.mode === "verify" && state.repos.length > 0
          ? summarizeVerification(state.repos).text
          : null
      );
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
        const seeded = upsertReposInState(state, data.cards);
        saveState({ ...seeded, startedAt: seeded.startedAt ?? Date.now() });
      } else if (!state.startedAt) {
        saveState({ ...state, startedAt: Date.now() });
      }
      const effectiveTotal = Math.max(
        state.repos.length,
        data.decidedCount + data.remainingCount
      );
      setTotalCount(effectiveTotal);
      setCards(data.cards);
      setDecidedCount(data.decidedCount);
    } catch {
      setError("네트워크 오류로 카드를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [syncCountsFromState]);

  useEffect(() => {
    void fetchBatch();
  }, [fetchBatch]);

  const startRound2 = () => {
    const st = loadState();
    const holdNames = new Set(
      st.decisions.filter((d) => d.verdict === "hold").map((d) => d.fullName)
    );
    const heldRepos = st.repos.filter((r) => holdNames.has(r.fullName));
    const rankedHeld: RankedRepoCard[] = rankRepos(heldRepos, st.weights).map(
      (repo) => ({
        ...repo,
        score: scoreRepo(repo, st.weights),
        matchedKeywords: matchedKeywordsOf(repo, st.weights),
      })
    );
    setRound(2);
    setRound2Total(rankedHeld.length);
    setRound2Done(0);
    setFlipped(false);
    setCards(rankedHeld);
  };

  const currentCard = cards[0] ?? null;

  useEffect(() => {
    if (hintCheckedRef.current || loading || !currentCard || decidedCount > 0) {
      return;
    }
    hintCheckedRef.current = true;
    if (typeof window === "undefined" || !window.matchMedia) return;

    const isMobileWidth = window.matchMedia("(max-width: 639px)").matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (!isMobileWidth || !isCoarsePointer) return;

    try {
      if (window.localStorage.getItem("repopick_swipe_hint_seen") === "1") {
        return;
      }
      window.localStorage.setItem("repopick_swipe_hint_seen", "1");
    } catch {
      // Ignore storage access errors and show once in this session
    }

    setShowSwipeHint(true);
    setFadingSwipeHint(false);
    const fadeTimer = setTimeout(() => setFadingSwipeHint(true), 2200);
    const hideTimer = setTimeout(() => {
      setShowSwipeHint(false);
      setFadingSwipeHint(false);
    }, 2500);
    hintTimersRef.current = [fadeTimer, hideTimer];
  }, [currentCard, decidedCount, loading]);

  const handleDecision = useCallback(
    async (verdict: Verdict) => {
      dismissSwipeHint();
      if (!currentCard || submitting) return;
      if (round === 2 && verdict === "hold") return;

      setSubmitting(true);
      setError(null);

      try {
        const current = loadState();
        const nextState = recordDecisionInState(
          current,
          currentCard,
          verdict,
          new Date().toISOString(),
          verdict === "yes" ? adoptMemo : undefined
        );
        saveState(nextState);

        setDecidedCount(nextState.decisions.length);
        setYesCount(
          nextState.decisions.filter((d) => d.verdict === "yes").length
        );
        setHoldCount(
          nextState.decisions.filter((d) => d.verdict === "hold").length
        );
        setFlipped(false);
        setAdoptMemo("");

        const rest = cards.slice(1);
        if (round === 2) {
          setRound2Done((prev) => prev + 1);
          setCards(rest);
        } else if (rest.length === 0) {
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
    [adoptMemo, cards, currentCard, dismissSwipeHint, fetchBatch, round, submitting]
  );

  const handleCardPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    dismissSwipeHint();
    if (isBusy || isInteractiveTarget(e.target)) {
      pointerStateRef.current = null;
      return;
    }
    const width = cardRef.current?.offsetWidth || 320;
    pointerStateRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      width,
      moved: false,
    };
    setIsDragging(false);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = pointerStateRef.current;
    if (!st || st.pointerId !== e.pointerId || isBusy) return;

    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    const dist = Math.hypot(dx, dy);

    // If flipped and user is scrolling vertically, do not hijack as horizontal swipe
    if (!st.moved && flipped && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) >= 10) {
      pointerStateRef.current = null;
      setIsDragging(false);
      setDragX(0);
      return;
    }

    if (dist >= 10) {
      if (!st.moved) {
        st.moved = true;
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if capture is unsupported
        }
      }
      setDragX(dx);
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
    const st = pointerStateRef.current;
    pointerStateRef.current = null;
    if (!st || st.pointerId !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (cancelled || isBusy) {
      setIsDragging(false);
      setDragX(0);
      return;
    }

    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    const dist = Math.hypot(dx, dy);

    if (!st.moved && dist < 10) {
      setIsDragging(false);
      setDragX(0);
      if (!isInteractiveTarget(e.target)) {
        setFlipped((prev) => !prev);
      }
      return;
    }

    const threshold = st.width * 0.3;
    if (Math.abs(dx) >= threshold) {
      const dir = dx > 0 ? "right" : "left";
      const verdict: Verdict = dir === "right" ? "yes" : "no";
      setIsDragging(false);

      if (prefersReducedMotion()) {
        setDragX(0);
        setFlyOutDir(null);
        void handleDecision(verdict);
        return;
      }

      setFlyOutDir(dir);
      setDragX(dir === "right" ? st.width + 160 : -(st.width + 160));
      swipeTimerRef.current = setTimeout(() => {
        setDragX(0);
        setFlyOutDir(null);
        void handleDecision(verdict);
      }, 240);
      return;
    }

    setIsDragging(false);
    setDragX(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (isBusy) return;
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
  }, [handleDecision, isBusy]);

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

  const displayTotal = round === 2 ? round2Total : totalCount;
  const displayDone = round === 2 ? round2Done : decidedCount;
  const currentIndex = currentCard
    ? Math.min(displayDone + 1, Math.max(displayTotal, 1))
    : displayTotal;
  const progressPct =
    displayTotal > 0
      ? Math.min(100, Math.round((displayDone / displayTotal) * 100))
      : 0;

  return (
    <main className="mx-auto max-w-2xl overscroll-none px-4 max-sm:-mt-[57px] max-sm:flex max-sm:h-[100dvh] max-sm:flex-col max-sm:overflow-hidden max-sm:pt-[65px] max-sm:pb-3 sm:py-8">
      {/* Progress Bar & Always-visible Reference Deck Button */}
      <div className="mb-3 shrink-0 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 sm:mb-6 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-indigo-300">
              {displayTotal}장 중 {currentIndex}장
            </span>
            {round === 2 && (
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                2라운드 · 보류 카드 재검토
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={yesCount === 0}
            onClick={() => router.push("/picks")}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            레퍼런스 덱 보기
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        {task && (
          <p className="mt-1.5 truncate text-xs text-slate-400">
            과제: {task}
          </p>
        )}
        {verifySummary && (
          <div className="mt-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200">
            검증 요약: {verifySummary}
          </div>
        )}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 space-y-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <div>{error}</div>
          <button
            type="button"
            onClick={() => {
              const quant = TASK_PRESETS[0];
              startDeckSession(quant.task, quant.keywords, getDomainDeck("quant"));
              setRound(1);
              setError(null);
              void fetchBatch();
            }}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            예시 덱으로 계속하기
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 py-20 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
          <p className="mt-3 text-sm">플래시카드 불러오는 중...</p>
        </div>
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <Check className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white">
            {round === 1 && holdCount > 0
              ? `1라운드 완료! 보류 카드가 ${holdCount}장 있습니다`
              : "모든 카드 분류를 마쳤습니다"}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            채택 {yesCount}장 · 보류 {holdCount}장 · 총 {decidedCount}장 검토
            완료
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {holdCount > 0 && (
              <button
                type="button"
                onClick={startRound2}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
              >
                보류 카드 다시 보기
              </button>
            )}
            <button
              type="button"
              disabled={yesCount === 0}
              onClick={() => router.push("/picks")}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              레퍼런스 덱 보기
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500"
            >
              새 과제 시작하기
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 max-sm:min-h-0 max-sm:flex-1 sm:gap-4">
          {/* Card Face Controls (outside draggable/tappable card element) */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              {flipped ? "뒷면 · 근거 및 메타데이터" : "앞면 · 핵심 요약"}
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                dismissSwipeHint();
                setFlipped((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-transform duration-100 hover:border-indigo-400 hover:text-white active:scale-[0.97] disabled:opacity-50"
            >
              <RotateCw className="h-3.5 w-3.5" />
              뒤집기
            </button>
          </div>

          {/* Card Stack Wrapper (next card peeks behind at scale 0.95) */}
          <div className="flashcard-perspective relative flex flex-col max-sm:min-h-0 max-sm:flex-1">
            {cards[1] && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl border border-slate-800/80 bg-slate-900/50 p-4 sm:p-6"
                style={{
                  transform: `scale(${Math.min(
                    1,
                    0.95 + (Math.abs(dragX) / 240) * 0.05
                  )})`,
                  opacity: Math.min(0.95, 0.55 + (Math.abs(dragX) / 240) * 0.4),
                  transition: isDragging
                    ? "none"
                    : "transform 220ms ease-out, opacity 220ms ease-out",
                }}
              >
                <div className="truncate text-lg font-bold text-slate-500">
                  {cards[1].fullName}
                </div>
              </div>
            )}

            {/* Tappable & Swipeable Flashcard Surface */}
            {(() => {
              const cardWidth = cardRef.current?.offsetWidth || 320;
              const dragRatio = Math.min(1, Math.abs(dragX) / (cardWidth * 0.35));
              const rotation = Math.max(
                -15,
                Math.min(15, (dragX / cardWidth) * 20)
              );
              const showAdoptLabel = dragX > 12;
              const showPassLabel = dragX < -12;

              return (
                <article
                  key={currentCard.fullName}
                  ref={cardRef}
                  onPointerDown={handleCardPointerDown}
                  onPointerMove={handleCardPointerMove}
                  onPointerUp={(e) => finishPointer(e, false)}
                  onPointerCancel={(e) => finishPointer(e, true)}
                  style={{
                    transform:
                      dragX !== 0
                        ? `translate3d(${dragX}px, 0, 0) rotate(${rotation}deg)`
                        : undefined,
                    opacity: flyOutDir ? 0 : 1,
                    transition: isDragging
                      ? "none"
                      : "transform 240ms ease-out, opacity 240ms ease-out",
                  }}
                  className={`flashcard-panel flashcard-panel-enter relative flex cursor-grab select-none flex-col rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-900 to-[#0d1320] p-4 shadow-2xl active:cursor-grabbing max-sm:min-h-0 max-sm:flex-1 sm:p-6 ${
                    isDragging || !flipped ? "touch-none" : ""
                  }`}
                >
                  {/* Swipe Direction Labels */}
                  {showAdoptLabel && (
                    <div
                      aria-hidden="true"
                      style={{ opacity: dragRatio }}
                      className="pointer-events-none absolute left-4 top-4 z-20 rounded-xl border-2 border-emerald-400 bg-emerald-500/20 px-3.5 py-1 text-base font-extrabold tracking-wider text-emerald-200 backdrop-blur-sm"
                    >
                      채택
                    </div>
                  )}
                  {showPassLabel && (
                    <div
                      aria-hidden="true"
                      style={{ opacity: dragRatio }}
                      className="pointer-events-none absolute right-4 top-4 z-20 rounded-xl border-2 border-rose-400 bg-rose-500/20 px-3.5 py-1 text-base font-extrabold tracking-wider text-rose-200 backdrop-blur-sm"
                    >
                      패스
                    </div>
                  )}

                  <div
                    className={`flashcard-flip-inner min-h-0 flex-1 ${
                      flipped ? "is-flipped" : ""
                    }`}
                  >
                    <div
                      aria-hidden={flipped}
                      className={`flashcard-face min-h-0 overflow-y-auto ${
                        flipped ? "pointer-events-none" : ""
                      }`}
                    >
              {currentCard.missing && (
                <div className="mb-3 inline-flex items-center rounded-full border border-rose-500/60 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
                  존재하지 않음
                </div>
              )}
              <h1 className="break-all text-2xl font-bold tracking-tight text-white">
                {currentCard.fullName}
              </h1>
              <p className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-200">
                {currentCard.description || "설명이 없는 리포지토리입니다."}
              </p>

              <div className="mt-5">
                <div className="mb-2 text-[11px] font-medium text-slate-400">
                  키워드 (강조된 태그는 과제·프로필과 매칭됨)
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
                              ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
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
                    </div>

                    <div
                      aria-hidden={!flipped}
                      className={`flashcard-face flashcard-face-back min-h-0 space-y-4 overflow-y-auto touch-pan-y pr-0.5 ${
                        !flipped ? "pointer-events-none" : ""
                      }`}
                    >
              <div className="flex items-center justify-between gap-2">
                <h2 className="break-all text-lg font-bold text-white">
                  {currentCard.fullName}
                </h2>
                <span className="shrink-0 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-200">
                  Score {currentCard.score.toFixed(1)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isStaleOrArchived(currentCard) && (
                    <span className="rounded-full border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-200">
                      관리 중단
                    </span>
                  )}
                  {(() => {
                    const badge = getLicenseBadge(currentCard.license);
                    const toneClass =
                      badge.tone === "safe"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                        : badge.tone === "warn"
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                        : "border-slate-700 bg-slate-800 text-slate-300";
                    return (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass}`}
                      >
                        {badge.label}
                      </span>
                    );
                  })()}
                </div>
                {currentCard.snapshotDate && (
                  <span className="text-[11px] text-slate-400">
                    기준일 {currentCard.snapshotDate}
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
                <div className="font-semibold text-emerald-300">추천 근거</div>
                <p className="mt-1 text-slate-300">
                  {currentCard.matchedKeywords.length > 0
                    ? `매칭 키워드: ${currentCard.matchedKeywords
                        .map((k) => `#${k}`)
                        .join(", ")} (점수 ${currentCard.score.toFixed(1)})`
                    : `기본 탐색 후보 (점수 ${currentCard.score.toFixed(1)})`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="text-slate-400">Stars</div>
                  <div className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-300">
                    <Star className="h-3.5 w-3.5" />
                    {formatStars(currentCard.stars)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="text-slate-400">최근 업데이트</div>
                  <div className="mt-1 font-semibold text-slate-200">
                    {formatDate(currentCard.pushedAt)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="text-slate-400">License</div>
                  <div className="mt-1 font-semibold text-slate-200">
                    {currentCard.license ?? "정보 없음"}
                  </div>
                </div>
                {typeof currentCard.contributorsCount === "number" && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-slate-400">기여자</div>
                    <div className="mt-1 font-semibold text-sky-300">
                      {currentCard.contributorsCount.toLocaleString()}명
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <div className="text-[11px] text-slate-400">git clone 명령</div>
                <code className="mt-1 block overflow-x-auto font-mono text-xs text-emerald-300">
                  git clone {currentCard.url}.git
                </code>
              </div>

              {(() => {
                const firstReads = getFirstReadPlaces(currentCard);
                if (firstReads.length > 0) {
                  return (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
                      <div className="font-semibold text-sky-300">먼저 볼 곳</div>
                      <ul className="mt-2 space-y-1.5">
                        {firstReads.map((place) => (
                          <li key={place.url}>
                            <a
                              href={place.url}
                              className="text-indigo-300 underline-offset-2 hover:text-indigo-200 hover:underline"
                            >
                              {place.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                }
                const estimatedPaths = getFirstLookPaths(task);
                return (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
                    <div className="font-semibold text-sky-300">
                      먼저 볼 곳 (추정)
                    </div>
                    <ul className="mt-2 space-y-1.5 text-slate-300">
                      {estimatedPaths.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
                    </div>
                  </div>

            <p className="mt-3 shrink-0 text-center text-[11px] text-slate-500 sm:mt-5">
              탭해서 뒤집기 · 좌우로 넘겨서 선택
            </p>
                </article>
              );
            })()}

            {/* First-Card Mobile Touch Swipe Hint Overlay (US-032) */}
            {showSwipeHint && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-black/35 px-4 text-center backdrop-blur-[1px] transition-opacity duration-300 ${
                  fadingSwipeHint ? "opacity-0" : "opacity-100"
                }`}
              >
                <span className="swipe-hint-hand text-3xl" role="presentation">
                  👆
                </span>
                <p className="mt-2 rounded-full bg-slate-950/80 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg">
                  좌우로 스와이프해서 선택해 보세요
                </p>
              </div>
            )}
          </div>

          {/* Optional Adopt Memo Input & Action Buttons (outside card) */}
          <div className="shrink-0 space-y-2 sm:space-y-3">
            <input
              type="text"
              value={adoptMemo}
              onChange={(e) => setAdoptMemo(e.target.value)}
              placeholder="채택 이유 한 줄 (선택)"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none sm:py-2.5"
            />

            {/* Round 1: 채택/보류/패스, Round 2: 채택/패스만 */}
            <div
              className={`grid gap-2.5 ${
                round === 2 ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDecision("no")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 py-3 text-sm font-semibold text-rose-300 transition-transform duration-100 hover:bg-rose-500/20 hover:text-rose-100 active:scale-[0.97] disabled:opacity-50 sm:py-3.5"
              >
                <X className="h-4 w-4" />
                패스
              </button>
              {round === 1 && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDecision("hold")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-3 text-sm font-semibold text-amber-200 transition-transform duration-100 hover:bg-amber-500/20 hover:text-amber-100 active:scale-[0.97] disabled:opacity-50 sm:py-3.5"
                >
                  <Clock className="h-4 w-4" />
                  보류
                </button>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDecision("yes")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/20 py-3 text-sm font-semibold text-emerald-200 transition-transform duration-100 hover:bg-emerald-500/30 hover:text-white active:scale-[0.97] disabled:opacity-50 sm:py-3.5"
              >
                <Check className="h-4 w-4" />
                채택
              </button>
            </div>
            <p className="hidden text-center text-[11px] text-slate-500 sm:block">
              키보드 보조 단축키: ← 패스 · → 채택
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
