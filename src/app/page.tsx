"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Sparkles } from "lucide-react";
import {
  loadState,
  saveState,
  seedKeywordsInState,
  upsertReposInState,
} from "@/lib/storage";
import type { RepoCard } from "@/lib/types";

const SAMPLE_SETS = [
  "ai, agent, typescript",
  "nextjs, react, tailwind",
  "rust, cli, devtools",
  "self-hosted, docker, automation",
];

function parseKeywords(raw: string): string[] {
  return raw
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
}

export default function OnboardingPage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = parseKeywords(input);
  const isEmpty = parsed.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isEmpty) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords: parsed }),
      });

      const data = (await res.json()) as {
        error?: string;
        keywords?: string[];
        repos?: RepoCard[];
      };
      if (!res.ok) {
        setError(data.error ?? "프로필 생성 중 오류가 발생했습니다.");
        return;
      }

      const current = loadState();
      const withKeywords = seedKeywordsInState(
        current,
        data.keywords ?? parsed
      );
      const next = upsertReposInState(withKeywords, data.repos ?? []);
      saveState(next);

      router.push("/screen");
    } catch {
      setError("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          GitHub Repo 개인화 카드 스크리닝
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          원하는 Git Repo만{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
            카드로 빠르게 고르세요
          </span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          관심 키워드를 쉼표(,)로 구분해 입력하면 GitHub 리포지토리를 가져와
          카드 한 장씩 Yes/No로 스크리닝할 수 있습니다.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl"
      >
        <label
          htmlFor="keywords-input"
          className="block text-sm font-semibold text-slate-200"
        >
          관심 키워드 (쉼표로 구분)
        </label>
        <input
          id="keywords-input"
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          placeholder="예: ai, agent, typescript, cli"
          disabled={loading}
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
        />

        {isEmpty && (
          <p className="mt-2 text-xs text-amber-300/90">
            최소 1개 이상의 관심 키워드를 쉼표로 구분해 입력해야 시작할 수
            있습니다.
          </p>
        )}

        {parsed.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {parsed.map((kw, i) => (
              <span
                key={`${kw}-${i}`}
                className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs text-indigo-200"
              >
                #{kw.toLowerCase()}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4">
          <div className="mb-1.5 text-[11px] font-medium text-slate-500">
            빠른 예시 입력:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_SETS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={loading}
                onClick={() => {
                  setInput(sample);
                  setError(null);
                }}
                className="rounded-lg border border-slate-800 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isEmpty || loading}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              GitHub 리포지토리 불러오는 중...
            </>
          ) : (
            <>
              스크리닝 시작하기
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </main>
  );
}
