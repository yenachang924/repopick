import type { RepoCard } from "./types";

export interface FirstReadItem {
  label: string;
  url: string;
  kind: "readme" | "dir";
}

const HEADING_PATTERNS = [
  /quick\s*start/i,
  /getting\s*started/i,
  /installation|install/i,
  /usage/i,
];

const TARGET_DIRS = new Set([
  "examples",
  "example",
  "docs",
  "doc",
  "tutorials",
  "tutorial",
]);

function toGitHubHeadingSlug(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function getFirstReadPlaces(
  repo: Pick<RepoCard, "url" | "readmeHeadings" | "rootDirs">
): FirstReadItem[] {
  const items: FirstReadItem[] = [];
  const seenUrls = new Set<string>();

  const headings = repo.readmeHeadings ?? [];
  for (const pattern of HEADING_PATTERNS) {
    if (items.length >= 3) break;
    const found = headings.find((h) => pattern.test(h));
    if (found) {
      const slug = toGitHubHeadingSlug(found);
      const url = slug ? `${repo.url}#${slug}` : repo.url;
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        items.push({
          label: `README · ${found}`,
          url,
          kind: "readme",
        });
      }
    }
  }

  const dirs = repo.rootDirs ?? [];
  for (const dir of dirs) {
    if (items.length >= 3) break;
    if (TARGET_DIRS.has(dir.toLowerCase())) {
      const url = `${repo.url}/tree/HEAD/${encodeURIComponent(dir)}`;
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        items.push({
          label: `${dir}/ 디렉터리`,
          url,
          kind: "dir",
        });
      }
    }
  }

  return items.slice(0, 3);
}
