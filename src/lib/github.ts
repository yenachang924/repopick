import fixtureRepos from "./fixtures/repos.json";
import type { RepoCard } from "./types";

interface GitHubApiRepoItem {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  topics?: string[];
  html_url: string;
}

interface GitHubSearchResponse {
  items?: GitHubApiRepoItem[];
}

export function mapGitHubItemToRepoCard(item: GitHubApiRepoItem): RepoCard {
  return {
    fullName: item.full_name,
    description: item.description ?? "",
    stars: item.stargazers_count ?? 0,
    language: item.language ?? null,
    topics: Array.isArray(item.topics) ? item.topics : [],
    url: item.html_url,
  };
}

export function getFixtureRepos(): RepoCard[] {
  return (fixtureRepos as RepoCard[]).map((r) => ({
    ...r,
    topics: [...r.topics],
  }));
}

export async function searchRepos(
  keywords: string[],
  perPage = 30
): Promise<RepoCard[]> {
  const cleaned = keywords
    .map((k) => k.trim())
    .filter((k) => k.length > 0);

  const query = cleaned.length > 0 ? cleaned.join(" ") : "stars:>1000";
  const safePerPage = Math.min(Math.max(1, perPage), 100);
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=stars&order=desc&per_page=${safePerPage}`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoPick-App",
  };

  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 429 || !res.ok) {
      return getFixtureRepos().slice(0, safePerPage);
    }

    const data = (await res.json()) as GitHubSearchResponse;
    if (!Array.isArray(data.items) || data.items.length === 0) {
      return getFixtureRepos().slice(0, safePerPage);
    }

    return data.items.map(mapGitHubItemToRepoCard);
  } catch {
    return getFixtureRepos().slice(0, safePerPage);
  }
}
