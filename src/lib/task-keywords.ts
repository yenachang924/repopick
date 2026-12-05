export interface TaskPreset {
  id: "quant" | "backend" | "viz";
  label: string;
  task: string;
  keywords: string[];
}

export const TASK_PRESETS: TaskPreset[] = [
  {
    id: "quant",
    label: "퀀트 리서치",
    task: "논문 속 팩터 전략을 백테스트할 파이썬 레퍼런스 찾기",
    keywords: ["quant", "backtesting", "python", "finance", "factor"],
  },
  {
    id: "backend",
    label: "백엔드 공부",
    task: "Node/Python 백엔드에 JWT 인증 붙이는 예제 레포 찾기",
    keywords: ["backend", "jwt", "auth", "nodejs", "python", "fastapi"],
  },
  {
    id: "viz",
    label: "데이터 시각화",
    task: "웹에서 헬스 데이터 시계열 차트를 그릴 라이브러리 고르기",
    keywords: ["visualization", "chart", "timeseries", "javascript", "react"],
  },
];

const KEYWORD_DICTIONARY: { pattern: RegExp; keywords: string[] }[] = [
  { pattern: /퀀트|팩터|백테스트|금융|주식|quant|backtest|finance/i, keywords: ["quant", "backtesting", "finance"] },
  { pattern: /파이썬|python/i, keywords: ["python"] },
  { pattern: /자바스크립트|javascript|\bjs\b/i, keywords: ["javascript"] },
  { pattern: /타입스크립트|typescript|\bts\b/i, keywords: ["typescript"] },
  { pattern: /넥스트|next\.?js/i, keywords: ["nextjs", "react"] },
  { pattern: /리액트|react/i, keywords: ["react"] },
  { pattern: /노드|node\.?js|\bnode\b/i, keywords: ["nodejs", "backend"] },
  { pattern: /백엔드|서버|api|backend|fastapi|express|nest/i, keywords: ["backend", "api"] },
  { pattern: /인증|로그인|jwt|oauth|auth/i, keywords: ["auth", "jwt"] },
  { pattern: /시각화|차트|그래프|시계열|chart|visual|plot|d3|echarts/i, keywords: ["visualization", "chart", "timeseries"] },
  { pattern: /pdf|표\s*추출|파싱|문서|table/i, keywords: ["pdf", "parser", "extraction"] },
  { pattern: /에이전트|agent|llm|ai|인공지능/i, keywords: ["ai", "agent", "llm"] },
  { pattern: /rag|벡터|vector|검색|search/i, keywords: ["rag", "search", "vector-db"] },
  { pattern: /러스트|rust/i, keywords: ["rust"] },
  { pattern: /고랭|golang|\bgo\b/i, keywords: ["go"] },
  { pattern: /도커|docker|배포|데브옵스|devops/i, keywords: ["docker", "devops"] },
  { pattern: /데이터|분석|pandas|polars|data/i, keywords: ["data", "analytics"] },
  { pattern: /데이터베이스|db|sql|sqlite|postgres/i, keywords: ["database", "sql"] },
  { pattern: /cli|터미널|terminal/i, keywords: ["cli", "devtools"] },
  { pattern: /자동화|워크플로우|automation|workflow/i, keywords: ["automation", "workflow"] },
  { pattern: /웹|프론트|web|frontend|ui/i, keywords: ["web", "frontend"] },
];

export function extractKeywordsFromTask(taskText: string): string[] {
  const trimmed = taskText.trim();
  if (!trimmed) return [];

  const found = new Set<string>();
  for (const entry of KEYWORD_DICTIONARY) {
    if (entry.pattern.test(trimmed)) {
      for (const kw of entry.keywords) {
        found.add(kw);
      }
    }
  }

  // Also pick up explicit English tokens or comma-separated keywords as fallback
  const englishTokens = trimmed
    .toLowerCase()
    .split(/[\s,;/()]+/)
    .map((t) => t.replace(/[^a-z0-9-]/g, ""))
    .filter((t) => t.length >= 2 && t.length <= 20);

  for (const token of englishTokens) {
    if (found.size >= 8) break;
    found.add(token);
  }

  if (found.size === 0) {
    return ["opensource", "reference"];
  }

  return [...found].slice(0, 8);
}

export function detectPresetId(
  taskText: string
): "quant" | "backend" | "viz" | null {
  const t = taskText.trim();
  for (const preset of TASK_PRESETS) {
    if (preset.task === t) return preset.id;
  }
  if (/퀀트|팩터|백테스트|quant|backtest/i.test(t)) return "quant";
  if (/jwt|인증|백엔드|fastapi|nest|express/i.test(t)) return "backend";
  if (/시각화|차트|시계열|chart|plot|d3|echarts/i.test(t)) return "viz";
  return null;
}
