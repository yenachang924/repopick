# RepoPick — GitHub Repo 개인화 카드 스크리닝

## 1. 문제정의 (Problem Definition)
GitHub에는 매일 수많은 오픈소스 리포지토리가 올라오지만, **정보가 너무 많아 개인에게 맞는 repo를 고르기 어렵습니다.**  
검색 결과에서 탭을 여러 개 열고 긴 README를 훑는 과정은 피로도가 높고, 단순 Star만으로는 "내가 선호하거나 제외하고 싶은 기술 키워드"가 학습되지 않습니다.

**RepoPick**은 리포지토리를 **카드 한 장씩** 보여주고 `Yes / No`로 빠르게 스크리닝하면, 카드의 핵심 키워드(`topics`, `language`)가 SQLite DB에 가중치로 누적되어 **다음 카드와 최종 추천 목록을 실시간 개인화 랭킹**하는 도구입니다.

- **타겟 유저**: Git 기반 기술 정보(오픈소스, 라이브러리, 개발 도구, 레퍼런스)가 필요한 유저
- **Input**: 관심 키워드(온보딩) + 카드별 `Yes / No`
- **Output**: 개인화된 Git Repo 추천 목록 (`/picks`, Markdown 복사 지원) + 상위 10개 키워드 프로필
- **핵심 원칙**: LLM 호출 없이 투명한 규칙 기반 스코어링 (`Yes`: `+1.0`, `No`: `-0.5`)

자세한 범위와 하지 말아야 할 것들은 [`docs/SCOPE.md`](docs/SCOPE.md)를 참고하세요.

---

## 2. 사용 흐름 (User Flow)

1. **온보딩 (`/`)**: 관심 키워드를 쉼표로 구분해 입력 (예: `ai, agent, typescript`) → `POST /api/profile`로 키워드 가중치 `+1.0` 시드 및 GitHub Search API 결과 DB 저장
2. **카드 스크리닝 (`/screen`)**:
   - 한 번에 한 장씩 repo 카드(이름, 설명, stars, language, 키워드 chip, 매칭 키워드 강조) 표시
   - `Yes / No` 버튼 또는 키보드 화살표(`→` Yes / `←` No)로 빠르게 판단
   - 결정 즉시 `POST /api/decision`이 DB에 저장하고 키워드 가중치를 갱신
3. **추천 결과 Output (`/picks`)**:
   - `Yes`로 선별한 리포지토리를 개인화 점수 내림차순으로 표시
   - 누적된 **상위 10개 키워드 프로필** 시각화 + **Markdown 복사** 버튼 제공

---

## 3. 실행 방법

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (http://localhost:3000)
npm run dev
```

### 주요 스크립트

```bash
npm run typecheck  # TypeScript 타입 검사 (tsc --noEmit)
npm run lint       # ESLint 검사
npm run test       # Vitest 단위 테스트 (DB, GitHub client, Scoring)
npm run build      # 프로덕션 빌드
npm run reset      # 데모용 data/app.db 초기화
```

---

## 4. `GITHUB_TOKEN` 설정 (선택 사항)

`GITHUB_TOKEN`이 없어도 동작합니다. 다만 GitHub Search API의 비인증 요청 제한(분당 10회)에 걸리거나 네트워크 오류(`403`/`429`)가 발생하면 내장된 20개 로컬 fixture(`src/lib/fixtures/repos.json`)로 자동 fallback 됩니다.

실제 GitHub 검색 한도를 높이려면 `.env.local` 파일을 만들고 토큰을 설정하세요 (`.gitignore`에 의해 커밋되지 않습니다):

```bash
GITHUB_TOKEN=ghp_your_personal_access_token
```

---

## 5. 2분 데모 시나리오

1. **DB 초기화 (10초)**
   ```bash
   npm run reset
   npm run dev
   ```
2. **온보딩 입력 (20초)**: `http://localhost:3000` 접속 → `ai, agent, typescript` 입력 후 **스크리닝 시작하기** 클릭.
3. **카드 스크리닝 체험 (50초)**: `/screen`에서 매칭 키워드가 강조된 카드를 보며 `→` (Yes) 4~5장, `←` (No) 2~3장 빠르게 넘김. 상단의 `결정한 카드` 카운트 증가 확인.
4. **Output 확인 & 공유 (40초)**: 상단 **추천 결과 (`/picks`)** 클릭 → 점수 내림차순으로 정렬된 나만의 Git Repo 목록과 **Top 10 키워드 프로필** 확인 → **Markdown 복사** 버튼으로 즉시 문서/노트에 붙여넣기.

---

## 6. 기술 스택
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS
- **Database**: `better-sqlite3` (`data/app.db`)
- **Test**: Vitest
