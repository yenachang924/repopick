const GITHUB_URL_RE =
  /(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/gi;
const OWNER_REPO_RE =
  /(?<![A-Za-z0-9_.-/])([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9_.-]{1,100})(?![A-Za-z0-9_.-/])/g;

const IGNORED_OWNERS = new Set([
  "http",
  "https",
  "github.com",
  "www.github.com",
  "api",
  "blob",
  "tree",
  "issues",
  "pull",
]);

function cleanRepoName(raw: string): string {
  return raw.replace(/\.git$/i, "").replace(/[.,;:!?)]+$/, "");
}

export function extractRepoFullNames(text: string): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const add = (ownerRaw: string, repoRaw: string) => {
    const owner = ownerRaw.trim();
    const repo = cleanRepoName(repoRaw.trim());
    if (!owner || !repo) return;
    if (IGNORED_OWNERS.has(owner.toLowerCase())) return;
    if (repo.startsWith(".")) return;
    const key = `${owner.toLowerCase()}/${repo.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(`${owner}/${repo}`);
    }
  };

  // First extract github.com URLs
  for (const match of text.matchAll(GITHUB_URL_RE)) {
    add(match[1], match[2]);
  }

  // Remove URLs before scanning bare owner/repo patterns
  const withoutUrls = text.replace(/https?:\/\/\S+|github\.com\/\S+/gi, " ");
  for (const match of withoutUrls.matchAll(OWNER_REPO_RE)) {
    add(match[1], match[2]);
  }

  return ordered.slice(0, 20);
}
