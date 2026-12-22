# 보드게임 카페 프랜차이즈 모노레포

[![CI](https://github.com/ryushin01/avocado-monorepo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/avocado-monorepo/actions/workflows/ci.yml)

본사와 매장 직원이 쓰는 백오피스, 매장 손님이 쓰는 태블릿 키오스크, 일반 방문자가 보는 홍보 사이트를 한 저장소에서 관리합니다. 재고, 대여·반납, 예약, 현장 대기가 백오피스와 키오스크 사이에서 이어지고, 손님은 홍보 사이트에서 온라인으로 예약합니다.

**공개 데모:** [홍보 사이트](https://avocado-web-ryushin01.pages.dev/) · [백오피스](https://avocado-admin-ryushin01.pages.dev/) · [키오스크](https://avocado-kiosk-ryushin01.pages.dev/) ([둘러보는 법](docs/demo.md))

> **프로젝트 상태:** 포트폴리오 프로젝트입니다. 공개 데모는 서버 없이 브라우저만으로 돌고(Cloudflare Pages 정적 배포), 데이터는 방문자의 브라우저에 두며 30분마다 처음 상태로 돌아갑니다([docs/demo.md](docs/demo.md)). 실제로 운영하는 프랜차이즈가 아니며, 매장·직원·손님 데이터는 모두 가상입니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

화면의 매장, 직원, 손님, 이용 기록은 모두 개발용 시드 데이터입니다.

### 백오피스

| 대시보드                                                                                  | 통계                                                                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![대시보드: 요약 수치, 인기 게임 순위, 유형별 보유 차트](docs/images/admin-dashboard.jpg) | ![통계: 기간 비교, 일별 추이, 요일·시간대 히트맵](docs/images/admin-stats.jpg) |

| 예약·현장 대기                                                                      | 재고 관리                                                        |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![예약과 현장 대기를 한 화면에서 처리하는 화면](docs/images/admin-reservations.jpg) | ![매장별 재고 목록과 검색·필터](docs/images/admin-inventory.jpg) |

| 변경 이력                                                                     | 모바일 재고 목록                                                                        |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ![누가 언제 무엇을 바꿨는지 보여 주는 변경 이력](docs/images/admin-audit.jpg) | <img src="docs/images/admin-mobile.jpg" alt="모바일 화면의 재고 카드 목록" width="300"> |

### 현장 대기 흐름

손님이 키오스크에서 등록하면 카운터에 열어 둔 백오피스 화면에 새로고침 없이 표시되고(15초마다 갱신), 직원이 호출하면 손님이 키오스크에서 확인합니다.

![키오스크에서 대기를 등록하고, 백오피스에서 호출한 뒤, 키오스크에서 호출을 확인하는 흐름](docs/images/kiosk-flow.gif)

### 키오스크와 홍보 사이트

| 키오스크 시작                                                                               | 키오스크 게임 둘러보기                                                                |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| ![어두운 편집 디자인의 키오스크 시작 화면: 큰 제목과 번호 메뉴](docs/images/kiosk-home.jpg) | ![인원과 유형 외곽선 버튼으로 거르는 키오스크 게임 목록](docs/images/kiosk-games.jpg) |

| 홍보 사이트 홈                                                                                                    | 브랜드 소개                                                                                     |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| ![왼쪽에 고정된 사진과 매장 찾기 버튼, 오른쪽에 게임 유형별 소개가 있는 홍보 사이트 홈](docs/images/web-home.jpg) | ![브랜드 특징, 가상 매장 다섯 곳의 안내, 가맹 문의가 있는 소개 화면](docs/images/web-about.jpg) |

| 홈 유형 사진 (스크롤로 펼쳐짐)                                                                   | 매장 둘러보기 (스크롤로 옆으로 이동)                                                                                                |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| ![유형 소개 사이의 붉은 용 피규어 사진이 오른쪽 칸 폭 가득 펼쳐진 홈](docs/images/web-space.jpg) | ![어두운 화면에 고정된 매장 둘러보기에서 가운데 온 주사위 사진이 크게, 양옆 사진은 작게 보이는 소개 화면](docs/images/web-tour.jpg) |

## 주요 기능

- **백오피스:** 카탈로그, 매장 재고, 대여·반납, 예약과 현장 대기, 테이블 관리와 예약 배정(2시간, 가장 작은 빈 테이블 자동 배정), 매장·직원 관리, 대시보드, 통계, 변경 이력
- **키오스크:** 매장 보유 게임 둘러보기, 예약 확인과 도착 알림, 현장 대기 등록과 순서 확인, 시작 화면·게임 둘러보기의 당겨서 새로 고침(같은 동작의 "새로 고침" 버튼)
- **홍보 사이트:** 게임 유형 소개, 유형별 목록, 게임 상세, 브랜드·매장 소개, 온라인 예약(매장·날짜·인원을 고르면 빈 시간을 보여 주고, 예약하면 빈 테이블을 배정해 바로 확정). 홈 유형 사진은 스크롤하면 화면 가득 펼쳐지고, 소개 화면의 매장 둘러보기는 화면을 고정한 채 옆으로 걸어가듯 넘어갑니다(CSS 스크롤 타임라인). 게임 상세는 게임 정보와 이동 경로를 구조화 데이터(JSON-LD, schema.org `Game`·`BreadcrumbList`)로도 냅니다
- **권한과 개인정보:** 모든 서버 액션에서 권한 재확인, 손님 이름 가림, 기기별 키오스크 토큰
- **실시간 반영과 동시 작업:** 키오스크의 대기 등록·도착 알림이 열어 둔 직원 화면에 새로고침 없이 나타나고, 두 직원이 같은 재고·예약을 동시에 바꿔도 어긋나지 않습니다
- **접근성:** 본문 바로가기, 키보드로 쓰는 히트맵과 사이드바, 색에 의존하지 않는 표시. 백오피스·키오스크는 E2E에서 axe로, 홍보 사이트는 Lighthouse로 검사합니다

## 기술 스택

![Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, pnpm, Vitest, GitHub Actions](https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,postgres,pnpm,vitest,githubactions)

| 영역          | 기술                                                                                                                  | 이유                                                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 프레임워크    | Next.js 16 (App Router, Turbopack), React 19 (React Compiler)                                                         | 서버 컴포넌트와 서버 액션으로 API 층 없이 화면과 데이터를 연결합니다                                                                                                                           |
| 언어          | TypeScript 7 (`tsc7`, 타입 검사), TypeScript 6 (`typescript ~6.0.3`, 도구)                                            | `typescript-eslint`가 TS 7을 지원하지 않아 함께 씁니다. `typescript` 패키지를 7로 올리면 lint가 실패합니다. 백오피스 타입 검사가 약 3.9초에서 0.9초로 줄었습니다(1회 측정)                     |
| 구조          | Feature-Sliced Design 2.1, Steiger, pnpm 12 workspaces, Turborepo                                                     | 세 앱이 UI, 도메인 타입, 설정을 공유하고, 화면 코드의 의존 방향은 ESLint로, 폴더 구조는 Steiger로 검사합니다                                                                                   |
| UI            | shadcn/ui (Base UI), Tailwind CSS 4, lucide-react, Recharts, Embla Carousel, sonner, TanStack Table, TanStack Virtual | 컴포넌트를 저장소 안에서 직접 고칠 수 있습니다                                                                                                                                                 |
| 데이터        | PostgreSQL, Drizzle ORM, PGlite                                                                                       | 개발과 테스트는 설치 없이 PGlite로 돌고, 운영은 `DATABASE_URL`로 PostgreSQL에 붙습니다                                                                                                         |
| 인증·검증     | Auth.js 4, zod 4                                                                                                      | 이메일·비밀번호 로그인과 서버 쪽 입력 검증을 씁니다                                                                                                                                            |
| 날짜·시간     | date-fns 4, `@date-fns/tz`                                                                                            | 예약 시간대·날짜 경계·표시를 한국 시간(`Asia/Seoul`)으로 계산합니다. 함수별로 가져오고, 홍보 사이트에서는 서버 컴포넌트에서만 써서 손님 브라우저 번들은 늘지 않습니다                          |
| 테스트        | Vitest 5, Testing Library, Playwright, axe-core                                                                       | 규칙은 단위 테스트로, 화면 흐름과 접근성은 프로덕션 빌드 대상 E2E로 확인합니다                                                                                                                 |
| 부품 문서     | Storybook 11 (`@storybook/nextjs-vite`, a11y 애드온)                                                                  | 공통 UI 부품과 앱의 표시용 컴포넌트를 앱 밖에서 상태별로 보고, CI가 모든 스토리를 axe로 검사합니다                                                                                             |
| 품질          | ESLint 9 (FSD 경계 규칙, jsx-a11y), GitHub Actions, CodeRabbit                                                        | PR마다 타입 검사, 린트, 테스트, 빌드, E2E를 돌리고 리뷰를 받습니다                                                                                                                             |
| 성능 예산     | size-limit(세 앱), Lighthouse CI(홍보 사이트)                                                                         | 번들 크기와 Lighthouse 점수가 기준 아래로 떨어지면 PR을 막습니다                                                                                                                               |
| 시각 회귀     | Playwright `toHaveScreenshot`                                                                                         | 세 앱 주요 화면(데스크톱·모바일·키오스크)과 모든 스토리를 리눅스 기준 이미지와 비교합니다                                                                                                      |
| 커버리지 기준 | Vitest + `scripts/coverage-report.mjs`                                                                                | 로직 계층 80%, 전체는 기준선 아래로 못 내려갑니다                                                                                                                                              |
| 배포          | Cloudflare Pages(세 앱 공개 데모, 정적 데모 빌드)                                                                     | `main` 병합 때 Deploy 워크플로가 앱마다 `build:static` 뒤 `deploy:static`으로 올립니다. 설정과 Vercel로 되돌리는 법은 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#공개-데모-배포-cloudflare-pages) |
| 모니터링      | Sentry(세 앱)                                                                                                         | 브라우저와 서버 오류, 키오스크의 백오피스 연결 실패 같은 운영 오류를 모읍니다. 개인정보는 모으지 않고, DSN이 없으면 동작하지 않습니다                                                          |
| 분석          | PostHog, Web Vitals(홍보 사이트)                                                                                      | 실제 방문자의 LCP·INP·CLS와 페이지 이동을 모읍니다. 쿠키 없이 사람을 식별하지 않고, 키가 없으면 동작하지 않습니다                                                                              |

## 시작하기

Node.js 24 이상과 pnpm 12가 필요합니다. 명령은 모두 저장소 루트에서 실행합니다.

```bash
pnpm install
pnpm exec playwright install chromium   # E2E나 스토리 접근성 검사(test:stories)를 돌릴 때만
pnpm dev                                # 세 앱을 모두 띄움 (DB 설치 불필요)
pnpm preview                            # 세 앱을 프로덕션 빌드한 뒤 띄움 (.env 없이 메모리 DB·개발용 시드)
```

`.env` 파일이나 비밀값 없이 바로 동작합니다. 백오피스는 메모리 PGlite에 개발용 시드를 넣어 시작하고, 글꼴은 패키지(`geist`, Fontsource)에 든 파일을 함께 배포하며, 분석(PostHog)·오류 수집(Sentry)은 키가 없으면 내려받지도 보내지도 않습니다. 그래서 인터넷이 끊긴 상태에서도 설치 뒤에는 빌드·실행·화면이 모두 동작합니다(자세한 내용은 [오프라인 동작](docs/demo.md#오프라인-동작)).

| 앱          | 주소                                                        |
| ----------- | ----------------------------------------------------------- |
| 백오피스    | http://localhost:3000 (`admin@example.com` / `avocado1234`) |
| 키오스크    | http://localhost:3001                                       |
| 홍보 사이트 | http://localhost:3002                                       |

| 명령                                        | 설명                                                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm build`                                | 모든 앱 프로덕션 빌드                                                                                                               |
| `pnpm typecheck`                            | 타입 검사                                                                                                                           |
| `pnpm lint`                                 | ESLint, Steiger(FSD 구조)                                                                                                           |
| `pnpm check`                                | CI와 같은 검사 전부(단계별: `pnpm check static\|build\|lhci\|e2e\|stories\|visual`)                                                 |
| `pnpm test`                                 | 단위·컴포넌트 테스트                                                                                                                |
| `pnpm e2e`                                  | E2E 테스트 (외부 요청을 모두 막은 오프라인 검사 `offline.spec.ts`, 서버 쪽 외부가 끊긴 배포본 검사 `deployed-offline.spec.ts` 포함) |
| `pnpm storybook`                            | 공통 UI 부품과 세 앱의 표시용 컴포넌트 Storybook (http://localhost:6006, a11y 패널로 axe 결과 확인)                                 |
| `pnpm build-storybook && pnpm test:stories` | Storybook을 빌드하고 모든 스토리를 axe로 검사                                                                                       |
| `pnpm --dir apps/admin screenshots`         | README 화면과 키오스크 흐름 GIF 다시 만들기 (개발용 시드)                                                                           |
| `pnpm --filter @avocado/web size` / `lhci`  | 홍보 사이트 번들 크기 / Lighthouse 기준 검사 (먼저 빌드 필요)                                                                       |

## 프로젝트 구조

| 앱                | 폴더            | 포트 | 쓰는 사람                   | 내용                                                                                                             |
| ----------------- | --------------- | ---- | --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 백오피스          | `apps/admin`    | 3000 | 본사 관리자·매장 스태프     | 카탈로그, 매장 재고, 이용 기록(대여·반납), 예약·현장 대기·테이블 배정, 매장·직원 관리, 대시보드, 통계, 변경 이력 |
| 가맹점 런처       | `apps/launcher` | 3001 | 매장 손님 (태블릿 키오스크) | 매장 보유 게임 둘러보기, 예약 확인·도착 알림, 현장 대기 등록·순서 확인                                           |
| 프랜차이즈 사이트 | `apps/web`      | 3002 | 일반 방문자                 | 게임 유형 소개, 유형별 목록, 게임 상세, 브랜드·매장 소개, 온라인 예약, 공간 스크롤 연출                          |

```
apps/
├─ admin/        백오피스 (README.md, docs/architecture.md)
├─ launcher/     가맹점 런처 (손님용 키오스크)
└─ web/          프랜차이즈 홈페이지
packages/
├─ ui/           shadcn/ui 컴포넌트와 테마
├─ domain/       카탈로그 데이터·썸네일, 공통 타입, avocado 변환 스크립트
├─ logger/       서버 오류 로그
├─ monitoring/   Sentry 설정(개인정보 제외 규칙, 지연 로딩)
└─ config/       tsconfig, ESLint, 정적 데모 빌드 도구
docs/
├─ ARCHITECTURE.md      저장소 구성과 앱 사이 경계
├─ DESIGN_SYSTEM.md     토큰·글꼴·컴포넌트·접근성 기준
├─ design.md            설계 판단과 한계
├─ DEVELOPMENT.md       개발 가이드
├─ conventions.md       모든 앱 공통 작성 규칙
├─ sequence-diagrams.md 주요 흐름 시퀀스 다이어그램
├─ demo.md              공개 데모 둘러보는 법
├─ DEPLOYMENT.md        배포(공개 데모와 서버 운영)
├─ RUNBOOK.md           운영·되돌리기
├─ qa-checklist.md      실기기 QA
├─ adr/ · wbs/ · DECISIONS.md  결정 기록·작업 분해
└─ images/              README 화면 캡처
```

## 문서

| 문서                                                               | 내용                                                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| [아키텍처](docs/ARCHITECTURE.md)                                   | 세 앱·패키지 구성, 앱 사이 경계, 실행 모드, 품질 게이트               |
| [디자인 시스템](docs/DESIGN_SYSTEM.md)                             | 앱별 토큰·글꼴, 공통 컴포넌트, Storybook, 움직임, 접근성 기준         |
| [개발 가이드](docs/DEVELOPMENT.md)                                 | pnpm, 런처 설정, 스크립트 전체, 데이터 가져오기                       |
| [코드 규칙](docs/conventions.md)                                   | FSD, UI, 폼, 테스트 규칙과 알려진 함정                                |
| [설계와 한계](docs/design.md)                                      | 설계 판단, 알려진 한계, 범위 밖의 일                                  |
| [시퀀스 다이어그램](docs/sequence-diagrams.md)                     | 키오스크 예약 확인·도착 알림, 현장 대기 등록, 대여와 반납             |
| [백오피스](apps/admin/README.md)                                   | 기능, 개발용 계정                                                     |
| [백오피스 구조](apps/admin/docs/architecture.md)                   | 도메인 모델, 권한, 키오스크·온라인 예약 API, 테이블 배정, 렌더링 규칙 |
| [런처](apps/launcher/README.md), [홍보 사이트](apps/web/README.md) | 앱별 안내                                                             |
| [공개 데모](docs/demo.md)                                          | 둘러보는 법, 정적 데모 구조, 오프라인 동작                            |
| [배포](docs/DEPLOYMENT.md)                                         | 환경 변수, 첫 관리자 만들기, 마이그레이션, 보안                       |
| [운영 런북](docs/RUNBOOK.md)                                       | 확인할 곳, 되돌리기, 데모 DB·이미지 한도 같은 문제별 조치             |
| [보안 정책](SECURITY.md)                                           | 제보 방법, 비밀값, 인증·헤더, 개인정보 보관                           |
| [실기기 QA 체크리스트](docs/qa-checklist.md)                       | 매장 태블릿·화면 낭독기·휴대전화로 확인할 것 (릴리스 태그 전)         |
| [결정 기록(ADR)](docs/adr/001-nextjs-monorepo-separate-apps.md)    | 모노레포·세 앱 분리 배포·백오피스 화면과 백엔드 통합                  |
| [로드맵](ROADMAP.md)                                               | 버전별 흐름과 다음 후보                                               |
| [변경 기록](CHANGELOG.md)                                          | 버전별 변경                                                           |

## 웹 폰트

| 글꼴             | 쓰는 곳                                            | 굵기          |
| ---------------- | -------------------------------------------------- | ------------- |
| Quicksand        | 홍보 사이트 영문·숫자 (제목·본문·수치)             | 300~700 가변  |
| 나눔스퀘어라운드 | 홍보 사이트 한글 (제목·본문·수치 옆 글자)          | 400           |
| Geist            | 런처(영문·숫자 본문)                               | 가변          |
| Playfair Display | 런처 영문 큰 제목(한글은 운영체제 명조)            | 400~900 가변  |
| DM Sans          | 백오피스 영문·숫자 (제목·본문)                     | 100~1000 가변 |
| Gothic A1        | 백오피스 한글 (제목·본문, 쓰는 글자만 남긴 서브셋) | 400·700       |
| IBM Plex Mono    | 백오피스 고정폭 (경로 칩·라벨·표 머리·차트 수치)   | 400·500       |

저작자·라이선스·원본은 아래 출처 표에 있습니다. 모두 npm 패키지(Geist는 `geist`, 나머지는 Fontsource `@fontsource-variable/quicksand`·`@fontsource-variable/playfair-display`·`@fontsource-variable/dm-sans`·`@fontsource/ibm-plex-mono`)에 든 파일을 함께 배포해 같은 사이트에서 제공하므로, 빌드할 때도 글꼴 서버에 접속하지 않습니다. 나눔스퀘어라운드는 한글 완성형과 소스에 쓰인 글자만 남긴 woff2(`apps/web/src/_app/styles/fonts`, 약 170KB)를 저장소에 두고 `@font-face`로 씁니다. 백오피스의 한글은 KoPub World 돋움(눈누, 복제·배포 금지)이 허용되지 않아 적용하지 않고 기존 글꼴을 유지합니다.

## 출처

| 자료                                                                             | 저작자                                                                                | 사용 허락                                                                                                                                                               | 원본                                                                                                   |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Geist 글꼴                                                                       | The Geist Project Authors(Vercel)                                                     | SIL OFL 1.1                                                                                                                                                             | [vercel/geist-font](https://github.com/vercel/geist-font)                                              |
| DM Sans 글꼴                                                                     | The DM Sans Project Authors(Colophon Foundry)                                         | SIL OFL 1.1                                                                                                                                                             | [Instrument/instrument-sans](https://github.com/Instrument/instrument-sans)                            |
| Gothic A1 글꼴(백오피스 한글)                                                    | HanYang I&C                                                                           | SIL OFL 1.1                                                                                                                                                             | [Instrument/instrument-sans](https://github.com/Instrument/instrument-sans)                            |
| IBM Plex Mono 글꼴                                                               | IBM Corp.                                                                             | SIL OFL 1.1                                                                                                                                                             | [IBM/plex](https://github.com/IBM/plex)                                                                |
| 나눔스퀘어라운드 글꼴(쓰는 글자만 남긴 서브셋, `apps/web/scripts/build-font.py`) | NAVER Corp.(네이버 나눔글꼴)                                                          | SIL OFL 1.1                                                                                                                                                             | [yangheeryu/Gowun-Dodum](https://github.com/yangheeryu/Gowun-Dodum)                                    |
| Quicksand 글꼴                                                                   | The Quicksand Project Authors                                                         | SIL OFL 1.1                                                                                                                                                             | [Google Fonts](https://fonts.google.com/specimen/Comfortaa)                                            |
| Playfair Display 글꼴                                                            | The Playfair Project Authors                                                          | SIL OFL 1.1                                                                                                                                                             | [Google Fonts](https://fonts.google.com/specimen/Comfortaa)                                            |
| 아보카도 로고 (세 앱의 파비콘·로고, 키오스크 앱 아이콘, 홍보 사이트 공유 이미지) | [amonrat rungreangfangsai](https://www.flaticon.com/authors/amonrat-rungreangfangsai) | Flaticon 라이선스 (출처 표기: 홍보 사이트 바닥글, 백오피스 로그인 화면, 키오스크 시작 화면. 매장 태블릿에 설치한 키오스크 앱에서는 손님이 나가지 않게 링크 없이 글자로) | [Flaticon](https://www.flaticon.com/) 아이콘 6974016 (원본 512px: `apps/launcher/public/icon-512.png`) |
| 보드게임 상자 그림(게임 썸네일)                                                  | 각 게임의 출판사                                                                      | 확인 안 됨 (저작권은 출판사에 있고, 사용 허락을 받지 않은 포트폴리오용 썸네일)                                                                                          | [BoardGameGeek](https://boardgamegeek.com) (avocado 데이터의 게임별 `bggId`)                           |

홍보 사이트의 사진과 10위권 배지는 원작 avocado 프로젝트의 자료를 줄여 옮겼고(`pnpm import:avocado-media`), 매장·직원·손님 데이터는 가상 데이터입니다.
