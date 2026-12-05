import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Decision, KeywordWeights, RepoCard, Verdict } from "./types";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "app.db");

let singletonDb: Database.Database | null = null;

export function initSchema(db: Database.Database): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS repos (
      full_name TEXT PRIMARY KEY,
      description TEXT NOT NULL DEFAULT '',
      stars INTEGER NOT NULL DEFAULT 0,
      language TEXT,
      topics_json TEXT NOT NULL DEFAULT '[]',
      url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS decisions (
      full_name TEXT PRIMARY KEY,
      verdict TEXT NOT NULL CHECK (verdict IN ('yes', 'no')),
      decided_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS keyword_weights (
      keyword TEXT PRIMARY KEY,
      weight REAL NOT NULL DEFAULT 0
    );
  `);
}

export function createDb(dbPath: string = DEFAULT_DB_PATH): Database.Database {
  if (dbPath !== ":memory:") {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  const db = new Database(dbPath);
  initSchema(db);
  return db;
}

export function getDb(): Database.Database {
  if (!singletonDb) {
    singletonDb = createDb(DEFAULT_DB_PATH);
  }
  return singletonDb;
}

interface RawRepoRow {
  full_name: string;
  description: string;
  stars: number;
  language: string | null;
  topics_json: string;
  url: string;
}

function mapRepoRow(row: RawRepoRow): RepoCard {
  return {
    fullName: row.full_name,
    description: row.description,
    stars: row.stars,
    language: row.language,
    topics: JSON.parse(row.topics_json) as string[],
    url: row.url,
  };
}

export function upsertRepo(
  repo: RepoCard,
  db: Database.Database = getDb()
): void {
  const stmt = db.prepare(`
    INSERT INTO repos (full_name, description, stars, language, topics_json, url)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(full_name) DO UPDATE SET
      description = excluded.description,
      stars = excluded.stars,
      language = excluded.language,
      topics_json = excluded.topics_json,
      url = excluded.url
  `);
  stmt.run(
    repo.fullName,
    repo.description ?? "",
    repo.stars ?? 0,
    repo.language ?? null,
    JSON.stringify(repo.topics ?? []),
    repo.url
  );
}

export function getRepos(db: Database.Database = getDb()): RepoCard[] {
  const rows = db
    .prepare("SELECT full_name, description, stars, language, topics_json, url FROM repos")
    .all() as RawRepoRow[];
  return rows.map(mapRepoRow);
}

export function getRepoByFullName(
  fullName: string,
  db: Database.Database = getDb()
): RepoCard | null {
  const row = db
    .prepare(
      "SELECT full_name, description, stars, language, topics_json, url FROM repos WHERE full_name = ?"
    )
    .get(fullName) as RawRepoRow | undefined;
  return row ? mapRepoRow(row) : null;
}

export function saveDecision(
  fullName: string,
  verdict: Verdict,
  decidedAt: string = new Date().toISOString(),
  db: Database.Database = getDb()
): Decision {
  const stmt = db.prepare(`
    INSERT INTO decisions (full_name, verdict, decided_at)
    VALUES (?, ?, ?)
    ON CONFLICT(full_name) DO UPDATE SET
      verdict = excluded.verdict,
      decided_at = excluded.decided_at
  `);
  stmt.run(fullName, verdict, decidedAt);
  return { fullName, verdict, decidedAt };
}

export function getDecisions(db: Database.Database = getDb()): Decision[] {
  const rows = db
    .prepare(
      "SELECT full_name, verdict, decided_at FROM decisions ORDER BY decided_at DESC"
    )
    .all() as { full_name: string; verdict: Verdict; decided_at: string }[];
  return rows.map((r) => ({
    fullName: r.full_name,
    verdict: r.verdict,
    decidedAt: r.decided_at,
  }));
}

export function getWeights(db: Database.Database = getDb()): KeywordWeights {
  const rows = db
    .prepare("SELECT keyword, weight FROM keyword_weights")
    .all() as { keyword: string; weight: number }[];
  const weights: KeywordWeights = {};
  for (const row of rows) {
    weights[row.keyword] = row.weight;
  }
  return weights;
}

export function bumpWeight(
  keyword: string,
  delta: number,
  db: Database.Database = getDb()
): number {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) return 0;

  db.prepare(`
    INSERT INTO keyword_weights (keyword, weight)
    VALUES (?, ?)
    ON CONFLICT(keyword) DO UPDATE SET
      weight = ROUND(weight + excluded.weight, 4)
  `).run(normalized, delta);

  const row = db
    .prepare("SELECT weight FROM keyword_weights WHERE keyword = ?")
    .get(normalized) as { weight: number };
  return row.weight;
}
