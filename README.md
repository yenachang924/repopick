# RepoPick — 연구·공부용 GitHub 레퍼런스 플래시카드

## 1. 문제정의 (Problem Definition)
GitHub에는 수많은 오픈소스 리포지토리가 있지만, **정보가 너무 많아 지금 하려는 과제나 공부에 딱 맞는 레퍼런스를 고르기 어렵습니다.**  
**RepoPick**은 과제 문장에서 규칙 기반으로 핵심 키워드를 추출하고, GitHub 리포지토리를 **앞/뒤로 뒤집는 플래시카드**로 한 장씩 보여줍니다. `채택 / 보류 / 패스`로 빠르게 선별하면 브라우저(`localStorage`)에 키워드 가중치가 누적되어 다음 카드와 최종 **레퍼런스 덱 비교표**가 실시간 개인화됩니다.

- **타겟 유저**: Git 기반 레퍼런스 탐색이 필요한 개발자·연구자·학생
- **Input**: 과제 문장(또는 예시 과제/프리셋) + 카드별 `채택 / 보류 / 패스`
- **Output**: 과제별 채택 레포 비교표 + 선별 소요 시간 + `Notion용 Markdown 복사` + 키워드 프로필
- **핵심 원칙**: 로그인 없음, LLM 호출 없음, 서버 파일 쓰기 없음(Vercel 서버리스 즉시 배포 가능)

---

## 2. 심사 3단계 시나리오 (30초 핵심 체험)

1. **1단계 — 첫 화면 (`/`)**: `[예시 과제로 체험하기]` 버튼 클릭 (외부 API 호출 없이 퀀트 리서치 실제 스냅샷 덱으로 `/screen` 즉시 이동)
2. **2단계 — 플래시카드 (`/screen`)**: 카드를 확인(필요 시 `[뒤집기]`로 추천 근거·라이선스·업데이트 확인)하고 `[채택]` 3회 클릭
3. **3단계 — 레퍼런스 덱 (`/picks`)**: 상단 `[레퍼런스 덱 보기]` 버튼 클릭 → 채택 레포 비교표, 선별 소요 시간, `[Notion용 Markdown 복사]` 확인

---

## 3. 로컬 실행 방법

```bash
npm install
npm run dev        # 개발 서버 (http://localhost:3000)
```

프로덕션 빌드 및 실행:

```bash
npm run build
npm run start      # http://localhost:3000
```

주요 검증 스크립트:

```bash
npm run typecheck  # TypeScript 타입 검사 (tsc --noEmit)
npm run lint       # ESLint 검사
npm run test       # Vitest 단위 테스트
npm run build      # 프로덕션 빌드
```

---

## 4. Vercel 배포 방법 & 환경변수

RepoPick은 서버 DB 없이 **stateless API + 브라우저 `localStorage`**로 동작하므로 Vercel에 바로 배포할 수 있습니다.

1. GitHub 저장소를 Vercel 프로젝트로 Import (Framework Preset: **Next.js** 자동 감지)
2. **Environment Variables** 설정 (선택 사항):
   - `GITHUB_TOKEN`: GitHub Personal Access Token (미설정 시에도 비인증 API + 로컬 스냅샷 fixture로 정상 동작하며, 설정 시 GitHub Search API 호출 한도가 크게 늘어납니다)
3. **Deploy** 클릭 후 생성된 URL에서 바로 3단계 시나리오 실행 가능

---

## 5. 기술 스택
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS
- **State**: Browser `localStorage` + Stateless Next.js API Routes
- **Test**: Vitest
