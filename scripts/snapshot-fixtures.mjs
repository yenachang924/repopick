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

async function fetchRepo(fullName) {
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
  };
}

async function main() {
  const result = { quant: [], backend: [], viz: [] };

  for (const [domain, names] of Object.entries(DOMAIN_REPOS)) {
    for (const fullName of names) {
      const card = await fetchRepo(fullName);
      if (card) {
        result[domain].push(card);
        console.log(`✓ [${domain}] ${card.fullName} (★${card.stars}, license=${card.license ?? "none"}, archived=${card.archived})`);
      }
    }
  }

  const outPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "fixtures",
    "domain-decks.json"
  );
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + "\n", "utf-8");
  console.log(
    `\nSaved snapshot to ${outPath} (quant=${result.quant.length}, backend=${result.backend.length}, viz=${result.viz.length})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
