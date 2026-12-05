# RepoPick — MVP Scope

## 1. 문제정의 (Problem Definition)
- GitHub에는 수많은 오픈소스 리포지토리가 존재하지만, 정보가 너무 많아 개발자가 자신에게 맞는 repo를 빠르게 골라내기 어렵다.
- 검색 결과를 일일이 열어 긴 README를 읽는 비용이 크고, 어떤 패턴을 선호/비선호하는지 개인화 프로필로 축적되지 않는다.
- **타겟 유저**: Git 기반 기술 정보(오픈소스, 라이브러리, 도구, 레퍼런스)가 필요한 유저.

## 2. 해결 방향 (Input → DB → Output)
- **Input**: 초기 관심 키워드(쉼표 구분) + 리포지토리 카드별 `Yes / No` 스크리닝 선택.
- **DB (`data/app.db`)**: `repos`, `decisions`, `keyword_weights` 테이블에 카드의 핵심 키워드(`topics`, `language`) 가중치를 누적 (`yes`: `+1.0`, `no`: `-0.5`).
- **Output**:
  1. 개인화 점수로 실시간 재랭킹되는 다음 Git Repo 카드 큐 (`/screen`)
  2. `Yes`로 선별한 개인화 Git Repo 추천 목록 + 상위 10개 키워드 프로필 + Markdown 복사 (`/picks`)

## 3. 해야 할 것 (Must-Do / In-Scope)
- Next.js (App Router) + TypeScript + Tailwind CSS + `better-sqlite3` + `vitest` 고정 스택으로 단일 로컬 MVP 구축.
- GitHub Search API 연동 (`GITHUB_TOKEN` 선택 지원) + 403/429/네트워크 오류 시 20개 로컬 fixture fallback.
- LLM 없이 투명한 규칙 기반 키워드 가중치 스코어링 (`keywordsOf`, `applyDecision`, `scoreRepo`, `rankRepos`).
- 온보딩(`/`) → 카드 스크리닝(`/screen`, 버튼 + 좌/우 화살표 키) → 추천 결과 & 키워드 프로필(`/picks`, Markdown 복사).
- `npm run reset`으로 데모용 DB 초기화.

## 4. 하지 말아야 할 것 (Must-Not-Do / Out-of-Scope)
- 로그인 / 인증 / 다중 유저 지원 금지
- LLM 호출 금지 (순수 규칙 기반 랭킹만 사용)
- STT, Notion 연동, 배포, 모바일 앱, 스택 변경 금지

## 5. MVP 범위
- **US-001**: 프로젝트 스캐폴딩 & `docs/SCOPE.md`
- **US-002**: 타입 및 SQLite 저장 계층 (`better-sqlite3`) + 테스트
- **US-003**: GitHub 검색 클라이언트 + 20개 fixture fallback + 테스트
- **US-004**: 규칙 기반 개인화 scoring 모듈 + 테스트
- **US-005**: `/api/profile`, `/api/cards`, `/api/decision` API
- **US-006**: `/` 온보딩 화면
- **US-007**: `/screen` 카드 스크리닝 화면
- **US-008**: `/picks` Output 화면 + `GET /api/picks`
- **US-009**: `npm run reset`, 공통 헤더 네비게이션, `README.md`
