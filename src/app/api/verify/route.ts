import { NextRequest, NextResponse } from "next/server";
import { mapGitHubItemToRepoCard } from "@/lib/github";
import { extractRepoFullNames } from "@/lib/repo-parser";
import type { RepoCard } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text =
    body && typeof body === "object" && typeof (body as { text?: unknown }).text === "string"
      ? (body as { text: string }).text
      : "";

  const names = extractRepoFullNames(text);
  if (names.length === 0) {
    return NextResponse.json(
      { error: "유효한 owner/repo 또는 github.com URL을 찾지 못했습니다." },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoPick-Verify",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const repos: RepoCard[] = await Promise.all(
    names.map(async (fullName) => {
      try {
        const res = await fetch(`https://api.github.com/repos/${fullName}`, {
          headers,
        });
        if (res.status === 404) {
          return {
            fullName,
            description:
              "GitHub에서 찾을 수 없는 리포지토리입니다. AI 환각이거나 비공개/삭제된 저장소일 수 있습니다.",
            stars: 0,
            language: null,
            topics: [],
            url: `https://github.com/${fullName}`,
            pushedAt: null,
            license: null,
            archived: false,
            missing: true,
          };
        }
        if (!res.ok) {
          return {
            fullName,
            description: "GitHub API 조회 한도 또는 일시적 오류로 메타데이터를 불러오지 못했습니다.",
            stars: 0,
            language: null,
            topics: [],
            url: `https://github.com/${fullName}`,
            pushedAt: null,
            license: null,
            archived: false,
            missing: false,
          };
        }
        const item = await res.json();
        const card = mapGitHubItemToRepoCard(item);
        card.snapshotDate = new Date().toISOString().slice(0, 10);
        try {
          const cRes = await fetch(
            `https://api.github.com/repos/${card.fullName}/contributors?per_page=1`,
            { headers }
          );
          if (cRes.ok) {
            const link = cRes.headers.get("link") ?? "";
            const match = link.match(/[?&]page=(\d+)>;\s*rel="last"/);
            if (match) {
              const parsed = Number(match[1]);
              card.contributorsCount = Number.isFinite(parsed) ? parsed : null;
            } else {
              const arr = await cRes.json();
              card.contributorsCount = Array.isArray(arr) ? arr.length : null;
            }
          } else {
            card.contributorsCount = null;
          }
        } catch {
          card.contributorsCount = null;
        }
        return card;
      } catch {
        return {
          fullName,
          description: "네트워크 오류로 리포지토리 정보를 확인하지 못했습니다.",
          stars: 0,
          language: null,
          topics: [],
          url: `https://github.com/${fullName}`,
          pushedAt: null,
          license: null,
          archived: false,
          missing: true,
        };
      }
    })
  );

  return NextResponse.json({ repos });
}
