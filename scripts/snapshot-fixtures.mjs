import fs from "node:fs";
import path from "node:path";

const DOMAIN_REPOS = {
  quant: [
    "microsoft/qlib",
    "kernc/backtesting.py",
    "polakowo/vectorbt",
    "quantopian/zipline",
    "AI4Finance-Foundation/FinRL",
    "ranaroussi/yfinance",
    "sharebook-kr/pykrx",
    "FinanceData/FinanceDataReader",
  ],
  backend: [
    "fastapi/fastapi",
    "nestjs/nest",
    "expressjs/express",
    "fastapi/full-stack-fastapi-template",
    "goldbergyoni/nodebestpractices",
    "donnemartin/system-design-primer",
    "honojs/hono",
    "auth0/node-jsonwebtoken",
  ],
  viz: [
    "d3/d3",
    "vega/vega-lite",
    "plotly/plotly.js",
    "apache/echarts",
    "observablehq/plot",
    "recharts/recharts",
    "chartjs/Chart.js",
    "tradingview/lightweight-charts",
  ],
};

function getHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoPick-Snapshot",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function extractMarkdownHeadings(markdown) {
  const headings = [];
  const lines = markdown.split(/\r?\n/);
  let inCodeBlock = false;
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;
    const match = line.match(/^#{1,3}\s+(.+)$/);
    if (match) {
      const cleaned = match[1]
        .replace(/<[^>]+>/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[`*_~]/g, "")
        .trim();
      if (cleaned) headings.push(cleaned);
    }
  }
  return headings.slice(0, 40);
}

async function fetchReadmeHeadings(fullName) {
  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}/readme`, {
      headers: getHeaders(),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (typeof data.content !== "string") return [];
    const decoded = Buffer.from(data.content, "base64").toString("utf-8");
    return extractMarkdownHeadings(decoded);
  } catch {
    return [];
  }
}

async function fetchRootDirs(fullName) {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${fullName}/contents`,
      { headers: getHeaders() }
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter((entry) => entry && entry.type === "dir" && typeof entry.name === "string")
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

async function fetchContributorsCount(fullName) {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${fullName}/contributors?per_page=1`,
      { headers: getHeaders() }
    );
    if (!res.ok) return null;
    const link = res.headers.get("link") ?? "";
    const match = link.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (match) {
      const parsed = Number(match[1]);
      return Number.isFinite(parsed) ? parsed : null;
    }
    const data = await res.json();
    return Array.isArray(data) ? data.length : null;
  } catch {
    return null;
  }
}

async function fetchRepo(fullName, snapshotDate) {
  const res = await fetch(`https://api.github.com/repos/${fullName}`, {
    headers: getHeaders(),
  });
  if (!res.ok) {
    console.warn(`Skipping ${fullName}: HTTP ${res.status}`);
    return null;
  }
  const data = await res.json();
  const spdx = data.license?.spdx_id;
  const license =
    spdx && spdx !== "NOASSERTION" ? spdx : data.license?.name ?? null;

  const [readmeHeadings, rootDirs, contributorsCount] = await Promise.all([
    fetchReadmeHeadings(data.full_name),
    fetchRootDirs(data.full_name),
    fetchContributorsCount(data.full_name),
  ]);

  return {
    fullName: data.full_name,
    description: data.description ?? "",
    stars: data.stargazers_count ?? 0,
    language: data.language ?? null,
    topics: Array.isArray(data.topics) ? data.topics : [],
    url: data.html_url,
    pushedAt: data.pushed_at ?? null,
    license,
    archived: Boolean(data.archived),
    snapshotDate,
    contributorsCount,
    readmeHeadings,
    rootDirs,
  };
}

async function main() {
  const snapshotDate = new Date().toISOString().slice(0, 10);
  const result = { quant: [], backend: [], viz: [] };

  for (const [domain, names] of Object.entries(DOMAIN_REPOS)) {
    for (const fullName of names) {
      const card = await fetchRepo(fullName, snapshotDate);
      if (card) {
        result[domain].push(card);
        console.log(
          `✓ [${domain}] ${card.fullName} (★${card.stars}, headings=${card.readmeHeadings.length}, dirs=${card.rootDirs.length})`
        );
      }
    }
  }

  const domainOutPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "fixtures",
    "domain-decks.json"
  );
  fs.writeFileSync(
    domainOutPath,
    JSON.stringify(result, null, 2) + "\n",
    "utf-8"
  );
  console.log(
    `\nSaved domain snapshot to ${domainOutPath} (quant=${result.quant.length}, backend=${result.backend.length}, viz=${result.viz.length})`
  );

  // Also refresh src/lib/fixtures/repos.json with authentic GitHub API metadata
  const reposOutPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "fixtures",
    "repos.json"
  );
  if (fs.existsSync(reposOutPath)) {
    const existing = JSON.parse(fs.readFileSync(reposOutPath, "utf-8"));
    const refreshed = [];
    for (const item of existing) {
      if (!item || typeof item.fullName !== "string") continue;
      const card = await fetchRepo(item.fullName, snapshotDate);
      if (card) {
        refreshed.push(card);
        console.log(`✓ [repos.json] ${card.fullName} (★${card.stars})`);
      }
    }
    fs.writeFileSync(
      reposOutPath,
      JSON.stringify(refreshed, null, 2) + "\n",
      "utf-8"
    );
    console.log(
      `\nRefreshed repos.json with ${refreshed.length} real GitHub snapshots (snapshotDate=${snapshotDate})`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
