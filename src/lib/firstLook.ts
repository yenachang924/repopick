const FIRST_LOOK_RULES: { keywords: string[]; paths: string[] }[] = [
  {
    keywords: [
      "ci/cd",
      "ci",
      "cd",
      "배포 자동화",
      "github actions",
      "파이프라인",
    ],
    paths: [".github/workflows/", "Jenkinsfile", ".gitlab-ci.yml"],
  },
  {
    keywords: ["배포", "deploy", "도커", "docker", "컨테이너"],
    paths: ["Dockerfile", "docker-compose.yml", "deploy/"],
  },
  {
    keywords: ["테스트", "test"],
    paths: ["tests/", "test/", "vitest.config", "pytest.ini"],
  },
  {
    keywords: ["api", "서버", "backend", "백엔드"],
    paths: ["src/", "routes/", "api/"],
  },
  {
    keywords: ["설정", "config", "환경변수"],
    paths: [".env.example", "config/"],
  },
];

const DEFAULT_PATHS = ["README · Installation", "docs/", "examples/"];

export function getFirstLookPaths(taskText: string): string[] {
  const normalized = (taskText ?? "").trim().toLowerCase();
  if (!normalized) {
    return [...DEFAULT_PATHS];
  }

  const matched: string[] = [];
  const seen = new Set<string>();

  for (const rule of FIRST_LOOK_RULES) {
    const hit = rule.keywords.some((kw) => normalized.includes(kw));
    if (hit) {
      for (const p of rule.paths) {
        if (!seen.has(p)) {
          seen.add(p);
          matched.push(p);
        }
      }
    }
  }

  if (matched.length === 0) {
    return [...DEFAULT_PATHS];
  }

  return ["README", ...matched.slice(0, 3)];
}
