# RepoPick — 작업에 필요한 레퍼런스만 골라내는 카드 덱

## 1. 문제정의 (Problem Definition)
GitHub에는 수많은 오픈소스 리포지토리가 있지만, **정보가 너무 많아 지금 하려는 과제나 공부에 딱 맞는 레퍼런스를 고르기 어렵습니다.**  
**RepoPick**은 과제 문장에서 규칙 기반으로 핵심 키워드를 추출하고, GitHub 리포지토리를 **앞/뒤로 뒤집는 플래시카드**로 한 장씩 보여줍니다. `채택 / 보류 / 패스`로 선별하면 브라우저(`localStorage`)에 키워드 가중치가 누적되어 다음 카드와 최종 **레퍼런스 덱 비교표**가 실시간 개인화됩니다.

- **타겟 유저**: Git 기반 레퍼런스 탐색이 필요한 개발자·연구자·학생
- **Input**: 과제 문장(프리셋 3종·예시 체험), AI/블로그 추천 레포 목록 붙여넣기, 카드별 `채택 / 보류 / 패스` 및 선택 메모
- **Output**: 과제별 채택 레포 비교표, 선별 소요 시간, `Notion용 Markdown 복사`, URL 공유 링크, 키워드 프로필(Top 10)
- **핵심 원칙**: 로그인 없음, LLM 호출 없음, 서버 파일 쓰기 없음(Vercel 서버리스 즉시 배포 가능)

---

## 2. 심사 3단계 시나리오

1. 첫 화면(`/`)에서 `[예시 과제로 체험하기]` 클릭 (외부 API 호출 없이 퀀트 리서치 실제 스냅샷 덱으로 `/screen` 즉시 이동)
2. `/screen`에서 `[채택]` 3회 클릭 (필요 시 `[뒤집기]`로 추천 근거·기여자 수·라이선스·기준일·먼저 볼 곳 확인)
3. 상단 `[레퍼런스 덱 보기]` 클릭 → 채택 레포 비교표, 선별 소요 시간, `[Notion용 Markdown 복사]`, `[공유 링크 복사]` 확인

---

## 3. 구현된 주요 기능

- **과제 기반 시작 (`/`)**:
  - `[예시 과제로 체험하기]` 원클릭 체험 + 3개 도메인 프리셋(퀀트 리서치 / 백엔드 공부 / 데이터 시각화)
  - 과제 문장 규칙 기반 키워드 추출(LLM 미사용)
  - **AI·블로그 추천 목록 검증 모드**: 텍스트에서 `owner/repo` 및 `github.com` URL 추출 → 실존·관리 중단 여부 확인(`[붙여넣은 목록 검증하기]`, `[예시 목록으로 검증해보기]`)
  - **최근 레퍼런스 덱**: 이전에 만든 덱 최대 10개를 `localStorage`에서 다시 열기
- **플래시카드 고르기 (`/screen`)**:
  - 앞면(이름·요약·매칭 키워드 강조) / `[뒤집기]` 뒷면(추천 근거·점수·Stars·기여자 수·최근 업데이트·라이선스 판정 배지·`관리 중단` 배지·`기준일 YYYY-MM-DD`·`git clone` 명령·`먼저 볼 곳` 최대 3개)
  - 3갈래 분류(`[채택]` / `[보류]` / `[패스]`, 좌우 화살표 보조) + 보류 카드 2라운드(`[보류 카드 다시 보기]`)
  - 선택 입력 `채택 이유 한 줄 (선택)` 메모
  - 검증 모드 상단 요약 배너(`N개 중 사용 가능 A · 관리 중단 B · 존재하지 않음 C`)
- **레퍼런스 덱 결과 (`/picks`)**:
  - 과제 제목, 선별 소요 시간(`카드 N장 · M분 S초 만에 선별`), 채택 레포 비교표(모바일 375px 카드형 전환)
  - `[Notion용 Markdown 복사]` + `"복사됨"` 표시
  - `[공유 링크 복사]` (URL 해시 인코딩, 서버 저장 없음) 및 읽기 전용 공유 뷰(`[이 덱으로 나도 골라보기]`)
  - 키워드 프로필(Top 10)

---

## 4. 로컬 실행 및 검증

```bash
npm install
npm run dev          # 개발 서버 (http://localhost:3000)
```

프로덕션 빌드 및 검증 스크립트:

```bash
npm run check:robot  # UI 로봇 조건 자가 점검
npm run typecheck    # TypeScript 타입 검사 (tsc --noEmit)
npm run lint         # ESLint 검사
npm run test         # Vitest 단위 테스트
npm run build        # 프로덕션 빌드
npm run start        # 프로덕션 서버 실행
```

---

## 5. Vercel 배포 방법 & 환경변수

RepoPick은 **stateless API + 브라우저 `localStorage`**로 동작하므로 Vercel에 바로 배포할 수 있습니다.

1. GitHub 저장소를 Vercel 프로젝트로 Import (Framework Preset: **Next.js**)
2. **Environment Variables** (선택 사항):
   - `GITHUB_TOKEN`: GitHub Personal Access Token (미설정 시에도 비인증 API + 로컬 스냅샷 fixture로 정상 동작하며, 설정 시 검색·검증 API 한도가 높아집니다)
3. **Deploy** 클릭

---

## 6. 기술 스택
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS
- **State**: Browser `localStorage` + Stateless Next.js API Routes
- **Test**: Vitest
