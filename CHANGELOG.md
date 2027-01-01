# 변경 기록

버전별로 달라진 점을 적습니다. 형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따릅니다.

## [Unreleased]

### 추가

- 비밀값 검사(gitleaks 8.30.1, 체크섬 고정)를 CI와 커밋 훅에 넣음. CI는 커밋 기록 전체를, 훅은 커밋할 변경만 봄

### 보안

- 하위 의존성을 고친 판으로 올림 — `minimatch` 11.0.31(보안 경고가 11.0.25에서 모두 고쳐짐), `glob` 15.0.20, `ws` 8.23.4, `js-yaml` 4.3.3·5.6.2. 운영에서 돌아가는 화면과 기능은 그대로

### 변경

- 어드민에서 쓰지 않는 코드 2개를 지움(`RESERVATION_SOURCE_LABELS`, `ReservationTableChoice` 타입)
- 의존성 묶음 갱신(Dependabot #156을 ryushin01 커밋으로 다시 만듦): PGlite 0.6.4, Sentry 11.29.0, TanStack Table 9.3.8·Virtual 3.15.5, lucide-react 1.96.0, postgres 3.4.12, Storybook 11.1.2, PostHog 1.467.14, Steiger 0.11.1, Vite 8.4.6, lint-staged 17.7.1, Stylelint 18.3.0. 화면과 기능은 그대로

## [1.6.4] - 2026-12-25

### 변경

- 배포 워크플로(`deploy.yml`): `main` 배포 작업에서 Cloudflare 시크릿(`CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`)이 없으면 경고만 하고 초록색으로 끝나던 것을, 없는 이름을 알리며 실패하게 함
- GitHub `production` 환경을 `main` 브랜치에서만 쓸 수 있게 함(저장소 설정)

## [1.6.3] - 2026-12-25

### 수정

- 배포 워크플로(`deploy.yml`): 수동 실행에서 `main`이 아닌 브랜치를 고르면 병합되지 않은 코드가 세 데모(Cloudflare Pages 운영)에 올라갈 수 있던 것을 막음. `main`일 때만 배포 작업이 돎
- 배포 워크플로: Cloudflare 시크릿이 없어 배포를 건너뛴 실행이 배포된 실행과 똑같이 초록색으로만 보이던 것. 건너뛸 때 경고 주석과 실행 요약에 "배포하지 않음"을 남기고, 올린 뒤에는 세 데모 주소가 응답하는지 확인해 응답이 없으면 실패함

## [1.6.2] - 2026-12-23

### 변경

- 접근성 검사: 백오피스·키오스크 화면에서 끄던 글자 대비(`color-contrast`) 규칙을 다시 켜고, 사용자 결정(2026-12-23)으로 둔 공식 예외만 `packages/config/a11y-known-issues.mjs`(`KNOWN_A11Y_ISSUES`)에 색 조합으로 적어 뺌. 예외는 키오스크 회색 글자 `#6b6b6c`/`#161616`(약 3.4:1, 레퍼런스 색) 하나이고, 다른 색의 대비 위반은 E2E·Storybook 검사에서 그대로 실패함. 실패 메시지에 axe가 계산한 글자색·바탕색·대비를 함께 보임
- E2E의 axe 검사는 진행 중인 애니메이션이 끝난 모습을 검사함(메뉴·화면이 투명도 전환으로 나타나는 도중의 옅은 중간 색을 대비 위반으로 재지 않게)

### 수정

- 백오피스 알림(토스트, sonner `richColors`)의 글자 대비: 성공 `#008a2e`(4.25:1)·오류·경고·안내 글자가 옅은 바탕에서 4.5:1에 못 미쳐, 바탕·테두리는 그대로 두고 글자만 같은 계열의 진한 색(성공 `#006b2b`, 오류 `#b00000`, 경고 `#8a4a00`, 안내 `#005bb5`, 모두 6:1 이상)으로 바꿈. 대비 검사를 켜자 `offline.spec.ts`의 예약 등록 알림에서 드러남

## [1.6.1] - 2026-12-23

### 변경

- 의존성: Dependabot 마이너·패치 묶음 20건(#140)을 ryushin01 커밋으로 다시 만들어 넣음. next·eslint-config-next 16.5.3, @sentry/nextjs 11.28.0, storybook·@storybook/\* 11.0.7, @playwright/test 1.66.1, vite 8.4.4, @base-ui/react 1.10.0, @lhci/cli 0.18.0, posthog-js 1.467.2, lucide-react 1.94.0, turbo 2.11.17 등
- CI: 시각 회귀 이미지를 Playwright 1.66.1로 맞춤

### 수정

- 보안 경고(medium 2건) node-semver 범위 파싱 ReDoS: Babel이 끌어오는 6.3.1과 shadcn CLI(conf)가 끌어오는 7.8.5를 `pnpm-workspace.yaml` overrides로 6.3.2·7.8.6에 올림(개발 도구에서만 쓰임)

## [1.6.0] - 2026-12-22

### 추가

- 키오스크에 당겨서 새로 고침: 데이터를 보여 주는 화면(시작 화면, 게임 둘러보기)을 맨 위에서 아래로 72px 넘게 당겼다 놓으면 서버 데이터를 다시 받고(`router.refresh()`, 정적 데모는 브라우저 안 데이터를 다시 읽음), 그동안 진행 표시가 보였다 사라짐. 서버 컴포넌트만 다시 그리므로 고른 조건(주소 쿼리)은 그대로 남음
  - 입력하는 화면(예약 확인, 대기 등록)에는 넣지 않음. 손님이 넣던 값이 당김으로 흔들리지 않게 하려는 것이고, 브라우저 기본 당김 새로 고침(페이지를 통째로 다시 열어 입력이 사라짐)은 모든 키오스크 화면에서 `overscroll-behavior-y: contain`으로 끔
  - 접근성: 당김을 쓸 수 없는 키보드·화면 낭독기 사용자를 위해 두 화면 머리글 오른쪽 끝에 "새로 고침" 버튼(44px)을 두고, 새로 고치는 중·끝남·인터넷 끊김을 `role="status"`로 알림. 움직임 줄이기 설정이면 진행 표시가 돌지 않음
  - 새 의존성 없음. 손가락 계산은 `apps/launcher/src/shared/lib/pull-to-refresh.ts`(단위 테스트), 화면은 `shared/ui/pull-to-refresh.tsx`(스토리 `키오스크/PullToRefresh`), 머리글(`KioskHeader`)이 화면 종류를 보고 둠
- 테스트: 키오스크 E2E 3건(터치 당김으로 RSC 재요청·진행·완료 알림과 axe, 키보드 버튼과 끊김 안내, 입력 화면에는 없음)

### 변경

- README 키오스크 화면 2장을 새 머리글에 맞춰 다시 찍고, 시각 회귀 기준 이미지는 머리글 스토리 1장을 바꾸고 새 스토리 1장을 더함(CI 결과물. 키오스크 시작·게임 화면은 허용 오차 0.2% 안이라 그대로)

## [1.5.1] - 2026-12-15

### 변경

- 의존성: Dependabot 마이너·패치 묶음 29건(#131)을 ryushin01 커밋으로 다시 만들어 넣음. next·eslint-config-next 16.5.1, @sentry/nextjs 11.26.0 이상, @playwright/test 1.66.0, vite 8.4.2, vitest 5.1.2, @electric-sql/pglite 0.6.3, posthog-js 1.458.8, shadcn 4.24.1 등
- Storybook 10.6.8 → 11.0.5: storybook, @storybook/nextjs-vite, @storybook/addon-a11y, @storybook/addon-docs를 함께 올림(#118~#121. 봇 PR은 한 패키지씩 올려 판이 섞여 실패). 공식 마이그레이션 안내 기준 바꿀 설정 없음
- CI: 시각 회귀 이미지를 Playwright 1.66.0으로 맞춤

### 수정

- 백오피스 CSS 예산: @fontsource/ibm-plex-mono 5.3.2가 굵기별 묶음에 상자 그리기 문자(symbols2) 부분집합을 더해 22.22 kB로 예산 22.2 kB를 넘던 것을 이전과 같은 부분집합만 직접 불러와 21.97 kB로 줄임(#131 실패 원인)
- 단위 테스트: 잠금 파일에 남은 @types/node 24.19.2 때문에 next가 두 갈래로 깔려 `useAutoRefresh` 테스트의 `next/navigation` 대체가 듣지 않던 것을 #131과 같은 판으로 모아 고침. jsdom은 #131과 같은 31.2.0으로 맞춤(31.3.0은 Vitest 5.1.2와 Blob 처리가 맞지 않음)

## [1.5.0] - 2026-12-14

### 추가

- 홍보 사이트 게임 상세에 구조화 데이터(JSON-LD): 게임 이름·영문 이름·디자이너·출시년도·장르·인원·권장 나이·플레이 시간을 schema.org `Game`으로, 화면의 이동 경로(홈 > 대표 유형 > 게임)를 `BreadcrumbList`로 냄. 화면은 그대로이고 정적 데모에도 같은 HTML로 들어감(`apps/web/src/_pages/game/model/structured-data.ts`)

### 변경

- 소스 주석을 한국어 "~합니다" 어체로 통일: 파일·함수 머리 설명, 이유가 있는 곳의 설명, 로직·화면 코드의 의미 있는 줄 설명을 달고 JSDoc은 `//` 한 형식으로 맞춤(시드·데이터 파일은 맨 위 설명만)
- 같은 작업(#122)에 섞인 리팩터링(화면 동작은 그대로): 백오피스 목록 화면(감사 기록·게임·재고·플레이 기록)의 다음 쪽 불러오기를 `shared/lib/list.ts`의 `loadPage`로 공통화(테스트 `list.test.ts`), 무한 목록 세 곳의 `useCallback` 제거, 무한 목록·키오스크 기기 대화상자·런처 키패드에 `useEffectEvent`, 비밀번호 바꾸기 폼·런처 대기 등록에 `useActionState`, 게임·플레이 기록·예약 화면과 데모 DB 연결부의 서로 기다릴 필요 없는 조회를 `Promise.all`로 병렬화
- CI: 문서만 바뀐 PR도 서식 검사(`pnpm format:check`)는 돌게 `format` 작업을 더함(필수 검사 `check`는 문서만 바뀌어도 그대로 성공으로 끝남)

- 공용 UI의 캐러셀·차트·사이드바 컨텍스트를 React 19 방식으로 바꿈(`<Context.Provider>` → `<Context value>`, `useContext` → `use`). 동작은 그대로
- 문서: AGENTS.md의 배포 확인 표현을 Cloudflare Pages 기준으로 고치고 공통 규칙 요약(기여자·배포·데모·코드 주석·문서 병합의 릴리스 생략)을 보강

### 수정

- 정적 데모가 서버 트리를 풀 때(`@avocado/ui/static-demo/resolve-server-tree`) 자식이 둘 이상인 요소를 배열 prop으로 다시 만들어 React가 "Each child in a list should have a unique key" 경고를 내던 것을 고침. 자식을 가변 인자로 넘겨 원래 JSX처럼 정적 자식으로 다룸(경고가 없는지 보는 테스트 추가)
- 백오피스 단위 테스트의 훅 시간 제한을 본문과 같은 30초로 맞춤. 테스트 DB(PGlite)를 `beforeEach`에서 만드는데 훅만 기본 10초라, 기기가 바쁠 때 `demo-proxy.test.ts`가 "Hook timed out in 10000ms"로 실패함
- 백오피스 무한 목록(`shared/ui/infinite-list.tsx`)의 주석 두 줄이 설명하는 줄의 아래에 붙어 있던 것을 위로 옮김
- README 촬영(`apps/admin/e2e/readme.screenshots.ts`): 1440×900 예약 화면에서 오른쪽 아래 휠 버튼이 표 마지막 줄 더보기(…) 버튼을 가리던 장면을 끝까지 내려 찍게 하고, 키오스크 흐름 GIF 5번째 장면에서 "호출함" 안내 창이 "현장 대기 N팀" 제목을 가리던 것을 제목을 안내 창 아래로 옮겨 찍게 함. 두 장면에 겹침 검사를 더하고 `admin-reservations.jpg`·`kiosk-flow.gif`를 다시 찍음

## [1.4.4] - 2026-12-07

### 변경

- 폰트 처방전 10차: 백오피스 영문·숫자를 Instrument Sans에서 DM Sans(OFL, Fontsource 가변)로, 한글을 Gothic A1(HanYang I&C, SIL OFL 1.1, 한글 완성형과 소스에 쓰인 글자만 남긴 400·700 서브셋 각 약 170KB, 이름표 "Avocado Admin Gothic", `apps/admin/scripts/fonts/build-gothic-a1.py`)로 바꿈. 라벨·경로 칩의 IBM Plex Mono(고정폭)는 그대로
- 제거: `@fontsource-variable/instrument-sans`
- 번들 예산: 백오피스 CSS 한도를 22.1 kB → 22.2 kB로 올림(한글 `@font-face` 두 개가 늘어 20바이트 초과)

## [1.4.3] - 2026-12-06

### 변경

- 화면별 폰트 적용: 홍보 사이트는 영문·숫자 Comfortaa → Quicksand(가변), 한글 고운돋움 → 나눔스퀘어라운드(네이버 나눔글꼴 OFL, 한글 완성형과 소스에 쓰인 글자만 남긴 서브셋 약 170KB, 굵기 400 하나). 키오스크는 영문 큰 제목의 세리프를 Didot·Bodoni 대체 글꼴에서 Playfair Display(가변)로 바꿈(한글은 운영체제 명조 그대로)
- 백오피스: 한글 KoPub World 돋움은 눈누 라이선스에 "수정·복제·배포 금지"가 있어 적용을 보류하고 기존 글꼴을 그대로 둠(영문은 기존 Instrument Sans 유지 선택)
- 안 쓰는 `@fontsource-variable/comfortaa`·`@fontsource/gowun-dodum` 제거

## [1.4.2] - 2026-12-06

### 변경

- 보안: 오버라이드로 minimatch 11.0.10(공유 패턴 캐시의 프로토타입 키 우회, 2026-12-05 경고)으로 올림(개발 도구 경로)
- 의존성: Dependabot 갱신을 같은 내용으로 반영 — `@electric-sql/pglite` 0.5.16 → 0.6.0, `@sentry/nextjs` ^11.13.0 → ^11.17.0, `@tanstack/react-virtual` ^3.14.26 → ^3.14.28, `lucide-react` ^1.74.0 → ^1.79.0, `recharts` ^3.11.0 → ^3.11.1, `@electric-sql/pglite-tools` 0.4.16 → 0.5.0, `@storybook/nextjs-vite` 10.6.7 → 10.6.8, `@testing-library/jest-dom` ^7.0.1 → ^8.0.0, `posthog-js` 1.447.6 → 1.454.2, `@storybook/addon-a11y` 10.6.7 → 10.6.8, `@storybook/addon-docs` 10.6.7 → 10.6.8, `storybook` 10.6.7 → 10.6.8
- 백오피스 CSS 번들 예산을 22 kB → 22.1 kB로 올림(의존성 수 버전이 올라 gzip 크기가 2바이트 늘어남)

## [1.4.1] - 2026-12-06

### 변경

- 배포 자동화: `main`에 병합되면 `.github/workflows/deploy.yml`이 세 앱을 `build:static`·`deploy:static`으로 Cloudflare Pages에 올림. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 건너뜀. 이 Mac에서 올리는 방법도 그대로 둠
- 배포 문서(AGENTS·README·RUNBOOK·deployment)를 자동 배포 기준으로 고침
- 이 문서 아래의 버전 비교 링크가 1.2.1에서 멈춰 있던 것을 1.4.1까지 채움

## [1.4.0] - 2026-12-06

Vercel 팀이 무료 사용량 초과로 2027-01-05까지 일시 중지되어(모든 주소 402) 세 앱의 공개 데모를 Cloudflare Pages로 옮겼다. Workers 무료 요금제(요청당 CPU 10ms)로는 서버에서 PGlite를 여는 백오피스를 돌릴 수 없어, 서버 없이 브라우저만으로 도는 정적 데모 빌드를 더했다. 서버 코드와 평소 빌드는 그대로다.

### 추가

- 정적 데모 빌드 `pnpm --filter <앱> build:static`(`NEXT_PUBLIC_STATIC_DEMO=1`)과 배포 `deploy:static`(wrangler, 이 Mac에서). 라우트는 `src/app`의 `*.demo.tsx`만 쓰고, 화면·서버 액션·저장소 코드는 그대로 브라우저 번들에 넣은 뒤 서버 연결(`next/cache`·`next/server`·`next/headers`, `server-only`, `"use server"`)만 브라우저용으로 바꾼다(`packages/config/static-demo`). 서버 컴포넌트 화면은 브라우저에서 미리 풀어 그린다(`@avocado/ui/static-demo/router`).
- 백오피스 정적 데모: 브라우저 PGlite(IndexedDB)에 서버와 같은 마이그레이션·개발용 시드를 넣고, 로그인은 서버와 같은 `authorize`로 확인해 세션을 브라우저 저장소에 둔다(`apps/admin/src/static-demo`). 30분이 지나면 처음 상태로 돌아간다.
- 키오스크·홍보 사이트 온라인 예약의 정적 데모: 백오피스 API 대신 같은 경로·응답 모양으로 답하는 브라우저 안 가짜 백오피스(`static-demo-backoffice.ts`, `static-demo-booking.ts`). 키오스크 예약 확인은 전화번호 뒷자리 1234·5678.
- 빌드 결과에 Cloudflare Pages `_headers`를 쓰는 `write-static-headers`. 보안 헤더 값은 운영과 같은 `securityHeaders()`이고, 브라우저에서 WebAssembly를 쓰는 백오피스만 `script-src`에 `'wasm-unsafe-eval'`을 더한다.

### 바뀜

- 공개 데모 주소: https://avocado-web-ryushin01.pages.dev/ · https://avocado-admin-ryushin01.pages.dev/ · https://avocado-kiosk-ryushin01.pages.dev/ (README·AGENTS.md·`docs/demo.md`·`docs/RUNBOOK.md`·`docs/DEPLOYMENT.md`).
- 데모 안내: 정적 데모에서는 데이터가 이 브라우저에만 저장되고 세 데모가 서로 이어지지 않는다고 알린다. 홍보 사이트 정적 데모는 이미지 최적화 서버가 없어 게임 표지를 처음부터 함께 배포한 썸네일로 보여 준다.
- 문서: `docs/DEPLOYMENT.md`에 Cloudflare Pages 배포와 Vercel로 되돌리는 방법(마지막 Vercel 판 `v1.3.3`)을 적었다.

### 고침

- 커밋 전 검사(husky → lint-staged)가 `.ts`·`.tsx`·`.mjs` 파일을 커밋할 때 루트에 없는 `eslint`를 부르다 `ENOENT`로 실패하던 것을 고쳤다. 설정을 `lint-staged.config.mjs`로 옮기고, 파일을 가장 가까운 ESLint 설정 폴더(앱·`packages/ui`)별로 묶어 그 폴더에서 `eslint --fix`를 돌린다. 설정이 없는 곳(`pnpm lint`도 보지 않는 곳)은 Prettier만 돈다.
- 루트 파일만 바뀐 PR에서 CI `static`이 실패하던 것을 고쳤다. 바뀐 패키지만 검사하면(`--affected`) 커버리지 결과가 하나도 없어 `coverage-report.mjs`가 실패했는데, 이때는 비교를 건너뛴다.

### 제거

- 세 앱의 `vercel.json`(`main`만 배포, 백오피스 보관 기간 정리 크론). 되돌릴 때 `v1.3.3`에서 되살린다.

## [1.3.3] - 2026-12-05

### 추가

- 번들 분석: 앱마다 `analyze` 스크립트와 루트 `pnpm analyze:web`·`analyze:admin`·`analyze:launcher`. 세 앱이 Turbopack이라 webpack 전용 `@next/bundle-analyzer` 대신 Next.js 내장 `next analyze`를 쓴다. 의존성·빌드 결과는 그대로다.

### 바뀜

- `SECURITY.md` 취약점 제보를 저장소 Security 탭의 Report a vulnerability(비공개 제보)로 안내한다.

## [1.3.2] - 2026-12-05

### 추가

- Prettier(`printWidth` 120)와 `eslint-config-prettier`, `pnpm format`·`pnpm format:check`(`pnpm check static`에 포함). 전체 서식 정리는 별도 커밋으로 나눴고 동작은 그대로다.
- Stylelint(`stylelint-config-standard`, Tailwind at-rule·BEM·유틸리티 이스케이프 허용)와 `pnpm lint:css`(`pnpm check static`에 포함). 기존 CSS 위반을 고쳤다(`:root` 합치기, 세부도 낮은 규칙을 앞으로, 색 표기 등. 보이는 결과는 같다).
- husky + lint-staged: 커밋 때 바뀐 파일에만 ESLint·Stylelint(`--fix`)와 Prettier를 돌린다.
- 문서: `SECURITY.md`, `ROADMAP.md`, `docs/RUNBOOK.md`, `docs/adr/001-nextjs-monorepo-separate-apps.md`, `.github/PULL_REQUEST_TEMPLATE.md`. README 문서 표와 AGENTS.md를 맞췄다.

### 바뀜

- README CI 배지를 `main` 기준으로(`?branch=main`).
- 접근성 린트는 이미 `eslint-plugin-jsx-a11y` recommended 전부를 쓰고 있어 추가하지 않았다.

## [1.3.1] - 2026-12-05

### 고침

- 백오피스 휠 메뉴에서 마우스로 강조를 옮겨도 키보드 초점은 처음 항목에 남아, 이어서 Enter를 누르면 강조하지 않은 항목이 실행되던 것을 고쳤다. 포인터로 강조할 때 초점도 그 항목으로 옮긴다(스크롤은 하지 않음). 고치기 전에 실패하던 컴포넌트 테스트를 더했다.

## [1.3.0] - 2026-12-05

### 추가

- 백오피스에 휠 메뉴를 더했다. Surface Dial의 원형 메뉴처럼 원 위에 항목을 늘어놓는다.
  - 오른쪽 아래 휠 버튼을 누르는 순간 열리고, 누른 채 항목까지 끌어 떼면 그 항목을 실행한다(마우스·터치 같음). 버튼을 짧게 누르면 연 채로 남고, 항목을 눌렀다 떼면 실행한다. 항목이 아닌 곳에서 떼면 실행하지 않고, 원 밖에서 떼면 닫는다.
  - 마우스 휠·방향키로 돌려 고를 수 있다. 키보드 사용자는 Alt+W(맥은 Option+W)로 열고 Enter·Space로 실행한다. Esc·가운데 닫기 버튼으로 닫고, 닫으면 초점이 휠 버튼으로 돌아온다.
  - 항목: 화면 이동(역할별 메뉴, 지금 화면에 `aria-current`), 현재 화면 동작(본문의 `data-wheel-action` 버튼 — 게임·매장·직원·예약·대기 등록, 재고 게임 추가 — 과 검색칸으로 이동, 새로 고침), 보기(사이드바 접기·펴기, 전체 화면).
  - 휠 버튼이 페이지 끝 내용을 가리지 않도록 본문 아래에 빈 칸(64px)을 두었다. 시각 회귀 기준 이미지를 다시 만들었다.
  - 계산은 `widgets/app-shell/model/wheel.ts`, 화면은 `ui/command-wheel.tsx`(단위·컴포넌트 테스트, 스토리 포함).
  - 백오피스 CSS가 예산(22 kB)을 넘지 않도록 원 크기는 반지름에서 계산한 인라인 스타일로 두었다(#104).

### 바뀜

- 버튼 색을 쨍한 원색에서 앱별 대표색의 파스텔로 바꿨다. 글자는 진하게 두어 대비 4.5:1 이상을 지킨다.
  - 홍보 사이트: 주황(`#ff5100`) → 살구색(`#ffbc97`). 초점 외곽선과 소개·게임 화면의 아이콘은 주황 그대로다(`text-brand-orange`).
  - 백오피스: 잉크 검정 채움 → 옅은 회색(`--pastel: #dddcd5`). 주 버튼("잘린 버튼")·아이콘 주 버튼·테두리 버튼 hover·선택된 탭에 쓴다. 사이드바 메뉴 칩은 그대로다.
  - 키오스크: 흰색(`#eaeaea`) → 따뜻한 옅은 회색(`#d6d1c8`). 채운 버튼·선택된 필터 칩·메뉴 hover에 쓴다.
  - 시각 회귀 기준 이미지를 다시 만들었다(#103).
- 루트와 모든 앱·패키지의 버전을 1.3.0으로 맞췄다. `packages/logger`·`monitoring`·`ui`는 1.2.6에 머물러 있었다.

## [1.2.8] - 2026-12-05

### 고침

- 개발 도구가 끌어오는 의존성의 보안 취약점을 고쳐진 버전으로 올렸다(`pnpm audit`이 알려진 취약점 없음으로 나온다). 화면과 기능은 그대로다.
  - cross-spawn 7.0.6 → 7.1.2(critical·high, ESLint·Playwright 등 경유), ws 8.22.2 → 8.23.1(GHSA-37g9-w4hg-h9qr, high, Storybook 경유). `pnpm-workspace.yaml`에 오버라이드를 더했다.
- 한국 시간 13시 전에 `pnpm check static`을 돌리면 `apps/admin` 분기 커버리지가 44.76% → 44.6%로 내려가 기준선(44.74%) 아래로 실패하던 것을 고쳤다. 시드 예약이 오늘 13시부터라 그 전에는 지난 예약(입장·노쇼) 분기가 돌지 않았다. 시각을 고정한 시드 예약 단위 테스트를 더했다(#101).

## [1.2.7] - 2026-12-04

### 고침

- 보안 취약점이 고쳐진 버전으로 올렸다(`pnpm audit --prod`이 알려진 취약점 없음으로 나온다). 화면과 기능은 그대로다.
  - minimatch 11.0.4·11.0.5 → 11.0.10(GHSA-cf2h-pxjq-68xw, high), DOMPurify 3.4.17 → 3.5.1(GHSA-hrxw-jjj6-2g2j, high, posthog-js 경유), glob 14.0.x → 14.0.6 이상(ignore 패턴의 braceExpandMax 누락, moderate, @sentry/nextjs 경유). `pnpm-workspace.yaml`의 오버라이드 범위를 올렸다.
- 홍보 사이트 예약 화면의 시각 회귀가 날짜 때문에 날마다 실패하던 것을 고쳤다. 날짜가 바뀌는 자리(날짜 선택 상자, '…까지 예약할 수 있습니다' 안내)를 가리고, 대기 등록 화면은 이용 현황 문구가 나온 뒤 찍는다. 기준 이미지 3장을 바꿨다.
- 키오스크 예약 확인·도착 단위 테스트가 한국 시간 밤 11시대에 건너뛰어져, 그 시각대의 CI에서 `apps/admin` 커버리지가 기준선 아래로 내려가던 것을 고쳤다. 시계(`Date`만)를 낮 12시로 고정해 항상 실행한다.

### 바뀜

- 이용 기록에 반납 전 기록만 담는 부분 인덱스 `play_sessions_open_idx`(`cafe_id`, `game_id` WHERE `returned_at IS NULL`, 마이그레이션 `0006_play_sessions_open_idx.sql`)를 더했다. 이용 기록은 지우지 않고 쌓이는데, 키오스크 '보유 게임'과 재고 화면이 요청마다 세는 이용 중 수가 매장 이용 기록 전체를 읽고 있었다. 메모리 PGlite에서 반납한 기록 2만·10만 건이 더 쌓였을 때 0.55 → 3.17·10.66 ms로 늘던 것이 0.35·0.34·0.40 ms로 일정하다.

## [1.2.6] - 2026-11-27

### 바뀜

- 키오스크 '보유 게임' API(`/api/kiosk/cafes/[cafeId]/games`)를 빠르게 했다. 응답 내용·순서·상태 계산과 `Cache-Control: no-store`는 그대로다.
  - 매장 재고와 이용 중 수를 질의 하나로 읽고(`apps/admin/src/server/kiosk/games.ts`), 폐기한 게임은 DB에서 빼며 키오스크가 보여 주는 칸만 읽는다. 전에는 관리 화면용 재고 목록(게임의 모든 칸)과 이용 중 수를 따로 읽었다.
  - 기기 토큰 확인과 매장 조회를 함께 보내고(거절 순서 401·403 → 404는 같음), 매장은 전체 목록이 아니라 그 매장 한 줄만 읽는다(`findOpenCafe`, 키오스크 API 전체). 요청 하나의 DB 질의가 4번(3단계) → 3번(2단계)이 되어, 공유 데모 DB(Neon)처럼 질의마다 네트워크를 다녀오는 곳에서 더 줄어든다.
  - 로컬 프로덕션 빌드(메모리 PGlite, 동시 10개, 10초, main과 번갈아 3번): 초당 222\~237 → 285\~309건, p95 50\~68 → 41\~47 ms.
- 응답이 관리 화면 재고 목록으로 만든 결과와 같은지(폐기·점검 중·보유보다 많은 이용 포함, 모든 매장)와, 요청 하나가 DB를 세 번 넘게 읽지 않는지 검사한다(`createQueryCountingTestDb`).

## [1.2.5] - 2026-11-27

### 추가

- `pnpm check`(`scripts/check.mjs`): CI와 같은 검사를 한 명령으로 돌린다. 단계 `static`(보안 감사·타입·린트·커버리지) → `build`(빌드·세 앱 번들 예산) → `lhci` → `e2e` → `stories` → `visual`, 한 단계만 `pnpm check <단계> [인자]`. CI도 이 단계들을 부른다.
- 커버리지 기준(`scripts/coverage-report.mjs`, `coverage-baseline.json`): 로직 계층(백오피스 서버·저장소, model·lib·api·설정, 공통 패키지. 화면·훅·서버 액션·얇은 data 함수는 E2E가 봄)은 80%, 패키지 전체는 지금 값 아래로 내려가면 실패한다. 표를 CI 작업 요약(`$GITHUB_STEP_SUMMARY`)에 쓴다. 모자란 곳에 테스트를 더했다: 키오스크 API 라우트(인증·대기·예약 확인·도착, 실제 메모리 DB), 홍보 사이트 분석 로더, 예약·키오스크 API 계약 스키마.
- 시각 회귀(Playwright `toHaveScreenshot`): 세 앱 주요 화면(홍보 사이트·백오피스 데스크톱 1280×800·모바일 390×844, 키오스크 1280×800)과 모든 스토리(`e2e/visual.spec.ts`, `visual-stories.spec.ts`). 기준 이미지는 Playwright 공식 이미지(리눅스) 결과물이고, macOS에서는 `pnpm check visual`이 Docker 안(tmpfs)에서 돈다. 외부 요청을 끊고 움직임을 줄이며, 시각에 따라 바뀌는 이용 현황 글자는 가린다.
- 백오피스·키오스크 번들 예산(size-limit): 백오피스 JS 716 kB·CSS 22 kB, 키오스크 JS 352 kB·CSS 21 kB(지금 측정값 715.31·21.9, 351.5·20.28 kB).
- 로컬 백오피스 API 부하 측정 `pnpm load:api`(키오스크·예약 읽기 API, localhost만).

### 바뀜

- CI를 작업으로 나눠 병렬로 돈다: `changes`(문서만 바뀐 PR은 건너뜀) → `static`(PR은 `turbo --affected`)·`build` → `e2e` 2개 샤딩·`lighthouse`·`visual`(Playwright 공식 이미지 안)·`stories` → `check`(결과를 모아 판정, main 보호의 필수 검사 이름 그대로). 캐시는 pnpm, `.turbo/cache`(빌드 결과를 E2E·Lighthouse·시각 회귀가 다시 씀), `.next/cache`, Playwright 브라우저이고 원격 캐시는 쓰지 않는다. 이전 실행 취소(`concurrency`)는 그대로다. 리포트·차이 이미지는 실패할 때만 7일간 올린다.
- 홍보 사이트 JS를 449.88 → 382.8 kB로 줄였다(예산 450 kB는 그대로). 분석(PostHog)을 쓰는 기능만 든 slim 빌드(`posthog-js/dist/module.slim`)로 받고, slim에 없는 화면 안 주소 이동의 페이지 보기는 `shared/lib/analytics/pageviews.tsx`가 보낸다. 가짜 수집 서버로 확인한 이벤트(첫 화면·화면 안 이동·새로 연 화면의 `$pageview` 3건, `web_vitals`)는 바꾸기 전과 같다.

## [1.2.4] - 2026-11-27

### 추가

- 오프라인 검사를 세 앱의 모든 라우트와 주요 상태로 넓혔다(`apps/admin/e2e/offline.spec.ts`). 브라우저의 localhost 밖 요청을 모두 끊은 채 화면·상태마다 내용, 이미지·글꼴(깨진 그림·실패한 글꼴 0), axe 위반 0건을 본다.
  - 홍보 사이트: 홈, 모든 유형 화면, 게임(로컬 썸네일 대체), 소개, 없는 주소, 온라인 예약(빈 시간 찾기·매장 칸 오류·확정)
  - 백오피스: 로그인과 10개 화면(통계·재고·이용 기록·매장·직원·변경 이력·비밀번호 포함), 모바일 목록, 테이블 배정(선택 목록 열린 상태 포함), 실시간 반영(키오스크 대기 등록이 새로고침 없이 나타남)
  - 키오스크: 처음·보유 게임(이용 가능 거르기)·없는 주소, 대기 등록(칸 오류·번호표·내 순서), 예약 확인(뒷자리로 찾기·도착 알림 → 백오피스 '도착')
- 배포본에서 외부가 끊긴 경우를 보는 `apps/admin/e2e/deployed-offline.spec.ts`를 더했다. 같은 빌드를 공개 데모 설정(`NEXT_PUBLIC_DEMO_MODE=1`)으로 한 벌 더 띄우고(3110~3112) 공유 데모 DB·백오피스 주소를 아무도 듣지 않는 포트로 줘서, 백오피스는 임시 데이터와 `오프라인 데이터로 표시 중` 안내로 모든 화면을, 키오스크는 카탈로그 스냅숏(처음·보유 게임)과 연결 안내(대기·예약 확인)를, 홍보 사이트는 전화 예약 안내를 보여 주는지, 이미지 최적화가 402를 돌려줘도 사진·표지가 보이는지 본다.
- E2E 포트 시작 번호를 `E2E_PORT_BASE`로 옮길 수 있다(기본 3100). 로컬은 떠 있는 서버를 다시 쓰므로 다른 프로젝트가 3100번대를 쓰면 `E2E_PORT_BASE=4700 pnpm e2e`.
- 개발용 시드에 지난 변경 이력 8건을 넣었다. 처음 띄운 로컬·데모(30분마다 되돌림)의 변경 이력 화면이 비어 보이지 않는다. 시드에 없는 직원·매장의 기록은 뺀다(`apps/admin/src/server/audit/seed.ts`).

### 바뀜

- 홍보 사이트의 사이트 사진(큰 사진·유형 배너·매장 사진·메뉴 배너·10위권 표시)은 이미 줄인 webp라 Vercel 이미지 최적화를 거치지 않고 원본을 보낸다(`unoptimized`). 무료 요금제 변환 한도로 `/_next/image`가 402를 돌려주면(1.2.1의 백오피스 로고와 같은 원인) 대체가 없어 사진이 깨졌다. 게임 표지는 그대로 최적화하고 실패하면 로컬 썸네일로 바꾼다. Lighthouse(데스크톱)는 성능 0.98~1, 접근성·권장·SEO 1로 기준 안이다. JS 449.88 / 450 kB.
- E2E의 axe 검사 도우미를 `apps/admin/e2e/checks.ts` 하나로 모았다(`offline`·`a11y`·`booking`).

### 고침

- 스토리 접근성 검사(`pnpm test:stories`)가 Storybook a11y 애드온이 미리보기 안에서 스스로 돌리는 axe와 겹치면 "Axe is already running"으로 가끔 실패하던 문제를 고쳤다. 겹치면 잠깐 기다렸다 다시 검사한다(`packages/ui/scripts/analyze-when-idle.mjs`, `pnpm --filter @avocado/ui test`).
- Turborepo 빌드 캐시가 맞으면 앱의 `build` 스크립트(맨 앞의 `copy-catalog-assets public`)를 건너뛰고 `.next`만 되살려, 게임 썸네일(`public/images/games`)과 자리표시 그림이 없는 빌드가 뜨던 문제를 고쳤다. 원본 표지(BoardGameGeek)가 끊기면 대체할 썸네일까지 없어 표지가 비었다. 복사본을 `turbo.json` build `outputs`에 넣어 캐시와 함께 되살린다(`packages/domain/scripts/copy-assets.test.ts`).
- 접근성: 홍보 사이트와 키오스크의 없는 주소 화면에 제목(h1)이 없어 axe `page-has-heading-one`에 걸리던 문제를 고쳤다. 안내 문구("페이지를 찾을 수 없습니다", "화면을 찾을 수 없습니다")를 h1로 둔다. 모양은 그대로다.
- 접근성: 키오스크 공개 데모의 위쪽 안내 띠가 랜드마크 밖에 있어 axe `region`에 걸리던 문제를 고쳤다. 이름 붙은 보조 랜드마크(`<aside aria-label="공개 데모 안내">`)로 둔다.

## [1.2.3] - 2026-11-27

### 바뀜

- 손으로 짠 날짜·시간 계산과 표시를 date-fns 4(`date-fns/<함수>` 함수별 가져오기)와 `@date-fns/tz`(`tz("Asia/Seoul")`, `TZDate`)로 바꿨다. 화면의 날짜 문자열, 정렬, 자정·영업 마감 경계는 그대로이고, 실행 환경의 시간대와 무관하게 한국 시간으로 계산한다.
  - 백오피스 한국 시간 도우미(`apps/admin/src/shared/lib/kst-time.ts`): 한국 날짜 0시(`startOfDay`), 하루 범위·날짜 더하기(`parse`·`addDays`), 한국 날짜·시각 문자열(`format`), 경과 분(`differenceInMinutes`). UTC+9를 더하던 계산을 없앴다.
  - 온라인 예약 시간대(`entities/reservation/model/seating.ts`): 시각표(`eachMinuteOfInterval`, 12~20시 30분 간격), 준비 시간 60분(`addMinutes`·`isBefore`), 받는 기간 14일(`addDays`), 예약 겹침(`areIntervalsOverlapping`, 딱 2시간 차이는 겹치지 않음). 예약 폼의 한국 날짜·시각 → ISO 변환도 같은 도우미를 쓴다.
  - 예약 저장소: 테이블 배정 범위(`addMinutes`·`subMinutes`), 키오스크 도착의 당일 확인(`isSameDay`). 예약·대기 화면의 전날·다음날 이동, 예약 수정 폼의 시각.
  - 통계·대시보드: 기간 시작(`subDays`), 일별 날짜(`addDays`), 요일×시간대(`TZDate`로 기준 0시의 요일을 구하고 지난 시간으로 센다. 기록마다 `TZDate`를 만들면 13만 건에서 몇 초 걸려서다). 인기 게임 7·30일 범위, 주간 이용 횟수, 보관 기간(90일·하루).
  - 표시(`format`, `ko` 로캘): 백오피스 `14:05`·`11월 3일 (월) 14:05`·`11월 3일`·축 눈금 `11/3`, 이용 시간 `1시간 30분`(`formatDuration`), 키오스크 `오후 7:30`, 홍보 사이트 예약 날짜 `11월 21일 (토) · 내일`과 오늘 날짜.
  - 홍보 사이트(JS 449.89 / 450 kB)는 서버 컴포넌트(`booking-query.ts`)에서만 date-fns를 쓴다. 예약 완료 화면(클라이언트)의 방문 시각 표시는 `format-visit.ts`로 떼어 내 브라우저 내장 Intl을 그대로 쓴다. 클라이언트 JS 변화는 +4 B(gzip)다.
  - 백오피스·키오스크는 size-limit 예산이 없다. 클라이언트 표시 함수에도 date-fns를 써서 클라이언트 JS(gzip 합계)가 백오피스 704.3 → 715.2 kB(+10.9 kB), 키오스크 342.9 → 351.3 kB(+8.4 kB)로 늘었다(대부분 `format`과 `ko` 로캘).
  - 바뀌지 않은 것: 기존 화면에 "5분 전" 같은 상대 시간 표시는 없어 새로 만들지 않았다. 달력 기준 2년(보관 기간 변경 이력)은 윤일 처리가 달라지지 않게 그대로 두었다. 시드 데이터 생성 코드는 바꾸지 않았다.
- 경계값 단위 테스트를 더했다: 한국 자정(UTC 15시) 앞뒤, 월·연·윤일 넘김, 미국 서머타임 시간대에서 실행, 준비 시간 딱 60분·1밀리초 부족, 받는 기간 마지막 날, 겹침 1밀리초 차이, 그리고 바꾸기 전 계산(Intl·UTC+9)과 1~2년 동안 같은 결과인지 비교한다.

## [1.2.2] - 2026-11-27

### 바뀜

- 앱 서버 코드의 HTTP 호출을 Fetch API에서 SuperAgent(`superagent` 10)로 바꿨다. 동작·오류 처리·오프라인 대체는 그대로다.
  - 키오스크의 백오피스 키오스크 API 호출(`apps/launcher/src/shared/api/backoffice.ts`): Bearer 토큰, 데모 15초·그 밖 5초 시간 제한(`.timeout()`), 응답 zod 검증, 상태별 결과(not-found·rejected·unreachable)와 카탈로그 스냅숏 대체를 그대로 둔다.
  - 홍보 사이트의 예약 API 호출(`apps/web/src/shared/api/booking.ts`): 토큰·방문자 키(HMAC) 머리글, 5초 시간 제한, zod 검증, 전화 예약 안내(off)를 그대로 둔다.
  - 백오피스 공개 데모의 DB 중계(`apps/admin/src/db/demo-proxy.ts`): 보내는 쪽이 SuperAgent로 SQL을 보내고, 받은 응답을 zod로 확인한다(`as` 단언 제거).
  - 세 곳 모두 Node 런타임 서버 코드다. SuperAgent는 Next.js의 fetch 캐시를 거치지 않으므로 `cache: "no-store"`와 같게 매번 새로 읽고, 요청 시점 확인(`connection()`)은 그대로 부른다. 4xx·5xx는 `.ok(() => true)`로 받아 상태별로 나누고, 본문은 버퍼로 받아 JSON이 아니어도 예외 대신 검증에서 걸러 낸다.
  - Next.js fetch에만 있던 "프리렌더링이 끝나 끊긴 요청" 예외 처리는 SuperAgent에서 생기지 않아 지웠다(프리렌더링 중에는 `connection()`이 호출까지 가지 않게 한다).
  - 단위 테스트는 전역 `fetch`를 바꾸는 대신 로컬 HTTP 서버로 실제 요청을 주고받아 머리글·본문·시간 초과·연결 거부를 검사한다.

## [1.2.1] - 2026-11-23

### 고침

- 운영 백오피스의 로고(로그인 화면·사이드바)가 `/_next/image` 요청 402(Vercel 무료 플랜의 이미지 변환 한도)로 막혀 깨져 보이던 문제를 고쳤다. 로고는 12.8 kB 작은 PNG라 `next/image`에 `unoptimized`를 붙여 변환 없이 원본을 그대로 보낸다. 모양·크기는 그대로이고 `next.config.ts`는 건드리지 않았다. 백오피스의 모든 `next/image`에 `unoptimized`가 붙었는지 `unoptimized-images.test.ts`가 검사한다.

## [1.2.0] - 2026-11-23

### 바뀜

- 키오스크 디자인 개편: 디자이너 포트폴리오 사이트(scalzodesign.be)의 구도·색·간격·모션을 따라 어두운 편집 디자인으로 바꿨다. 기능·데이터·안내 문구는 그대로이고, 레퍼런스의 그림·문구·유료 글꼴·코드는 가져오지 않았다.
  - 색: 바탕 `#161616`, 흰 글자, 회색 글자·조작 테두리 `#6b6b6c`(레퍼런스 값 그대로, 약 3.4:1), 밝은 채움 `#eaeaea`. 사용자 지시로 글자 대비(4.5:1)는 무시하고, 키오스크 화면의 axe 검사에서만 `color-contrast` 규칙을 끈다(다른 접근성 규칙은 그대로). 키오스크에만 `.dark.kiosk-theme`으로 걸고 공통 테마 값은 바꾸지 않았다.
  - 글꼴: 큰 제목은 기기의 가는 세리프(Didot·AppleMyungjo 등, 새 의존성·외부 요청 없음)와 Geist를 섞고, 작은 꼬리표는 Geist Mono 대문자로 쓴다.
  - 구성: 모든 화면 위에 가로줄+세리프 상호·가운데 로고·오른쪽 메뉴와 외곽선 버튼으로 된 머리글, 시작 화면의 꼬리표 줄·소개 문단·두 줄 큰 제목·번호 메뉴 목록(`MENU /01`), 양 끝 삼각형 구분선, 게임 목록의 `GAME /01` 카드(둥근 표지·정보 줄·밑줄), 예약·대기의 두 단 배치·밑줄 입력칸·외곽선 숫자 패드·번호표 상자.
  - 상호작용: 외곽선 버튼은 누르거나 올리면 밝게 채워지고(0.3초), 큰 제목은 한 줄씩 올라오고 머리글·메뉴는 차례로 살짝 내려앉는다(투명도는 바꾸지 않아 글자 대비가 흔들리지 않음). 움직임 줄이기 설정에서는 모션을 끈다. 조작 크기 44px 이상과 `:focus-visible` 표시를 지킨다.
  - 오프라인 대체 화면(`offline.html`)도 같은 색으로 바꾸고 서비스 워커 캐시 이름을 `kiosk-offline-v2`로 올렸다. Storybook의 `키오스크/` 스토리는 키오스크 테마로 그린다.

## [1.1.0] - 2026-11-23

### 추가

- 오프라인 동작: 포트폴리오 데모가 외부 서비스 장애로 비어 보이지 않게 했다([docs/demo.md](docs/demo.md#오프라인-동작)).
  - 백오피스 공개 데모가 공유 Neon DB에 닿지 않으면(시간 초과·무료 한도 초과·오프라인) 인스턴스의 메모리 PGlite 시드로 대신하고 데모 안내에 `오프라인 데이터로 표시 중`(`role="status"`)을 알린다. 1분 뒤 다시 시도한다.
  - 키오스크 처음 화면·보유 게임이 백오피스에 닿지 않으면(공개 데모·개발 중) 함께 배포한 카탈로그 스냅숏과 로컬 썸네일로 보여 주고 같은 안내를 띄운다. 데모가 아닌 매장 운영에서는 기존 연결 안내를 그대로 보인다.
  - 홍보 사이트 게임 표지 원본(BoardGameGeek)을 받지 못하면 함께 배포한 썸네일로 바꾼다.
  - `pnpm preview`: `.env` 없이 세 앱을 빌드해 프로덕션 모드로 띄운다(메모리 DB·개발용 시드).
  - 오프라인 E2E(`apps/admin/e2e/offline.spec.ts`): localhost 밖 요청을 모두 끊고 홍보 사이트·백오피스·키오스크 주요 화면이 내용과 함께 뜨는지, axe 위반이 없는지 CI에서 검사한다.

### 수정

- 공개 데모의 데모 전용 DB 잠금이 멈춘 인스턴스에 묶여 백오피스·키오스크 요청이 끝없이 걸리던 문제: Vercel이 요청이 끊긴 인스턴스를 멈추면 마이그레이션 잠금을 받은 연결만 남아 다음 인스턴스가 기다렸다. 잠금 연결에 `lock_timeout` 20초와 `idle_session_timeout`·`idle_in_transaction_session_timeout` 15초를 걸어, 멈춘 보유자는 PostgreSQL이 끊고 기다리는 쪽은 20초 안에 받거나 실패하게 했다. 30분 되돌리기 트랜잭션에도 같은 제한을 건다.

### 바뀜

- 백오피스 디자인을 흑백 "콘솔" 스타일로 개편했다(레퍼런스: Koval SEO Console). 기능·데이터·화면 구성은 그대로이고 겉모습과 상호작용만 바뀐다.
  - 잉크(#111110)·흰 바탕 두 색, 모서리 없는 상자, 옅은 점 무늬 바탕. 토큰은 백오피스 `globals.css`에서만 덮어써 키오스크·홍보 사이트는 그대로다.
  - 글꼴: 본문·제목 Instrument Sans, 라벨·표 머리·경로 칩 IBM Plex Mono(Fontsource 패키지로 함께 배포해 오프라인에서도 동작). 백오피스는 더 이상 `geist`를 쓰지 않는다.
  - 사이드바 메뉴와 머리글 위치 표시를 `잉크 칸 + 테두리 라벨` 경로 칩으로 바꾸고, 마우스를 올리면 칩이 뒤집히며 현재 화면은 라벨이 잉크로 채워진다.
  - 화면 제목은 검은 판 라벨(고정폭 대문자) 아래의 크고 굵은 제목으로, 요약 칸(대시보드·통계)은 잉크 띠 라벨 아래의 큰 숫자로 바꿨다.
  - 주 버튼은 왼쪽 끝에 틈이 있는 "잘린 버튼"이고, 마우스를 올리거나 초점을 주면 틈이 오른쪽으로 쓸고 지나간다(움직임 줄이기 설정이면 바로 바뀜). 테두리 버튼은 마우스를 올리면 뒤집힌다.
  - 초점 표시는 모든 조작 요소에 3px 잉크 외곽선. 차트 단일 계열은 잉크, 히트맵은 잉크 명도 6단계로 바꿨다.
  - 로그인 화면을 레퍼런스 첫 화면 구도(왼쪽 주소 칩·오른쪽 워드마크, 큰 제목, 오른쪽 로그인 상자)로 바꿨다.
- 글꼴을 `next/font/google`(빌드 때 Google Fonts에서 받음) 대신 npm 패키지(`geist`, `@fontsource-variable/comfortaa`, `@fontsource/gowun-dodum`)의 파일로 바꿔, 인터넷 없이도 빌드된다.
- 세 앱의 로고·파비콘·키오스크 앱 아이콘을 새 아보카도 그림(Flaticon, amonrat rungreangfangsai)으로 바꿨다. 출처는 홍보 사이트 바닥글, 백오피스 로그인 화면, 키오스크 시작 화면(매장 태블릿에 설치한 키오스크 앱에서는 손님이 밖으로 나가지 않게 링크 없이 글자로)과 README에 적었고, 더는 쓰지 않는 Noto Emoji 라이선스 사본은 지웠다.
- 홍보 사이트의 공유 이미지(OG, `/images/og.png` 1200×630)를 주사위 사진에서 새 아보카도 그림과 `avocado` 로고 글자, 사이트 문구로 바꿨다.

## [1.0.0] - 2026-11-20

실제 서비스 런칭을 가정한 v1.0.0 고도화의 남은 일(P3)을 마쳤습니다. 손님 온라인 예약과 테이블 배정, 편집 폼 낙관적 잠금, 키오스크 오프라인 안내, 오류 모니터링, 보관 기간과 백업·복원, FSD 2.1·Steiger, 공통 UI·앱 컴포넌트 Storybook(모든 스토리 axe 검사), 백오피스·키오스크 공개 데모가 들어갑니다. 매장 태블릿과 화면 낭독기 실기기 점검은 [체크리스트](docs/qa-checklist.md)로 합니다.

### 추가

- 앱 컴포넌트 스토리: 백오피스(상태 배지 3종, 빈 목록, 폼 오류, 대화상자 버튼 줄, 차트 표, 화면 제목, 쪽 넘김)·키오스크(숫자 패드, 인원 고르기, 알림, 연결 안내)·홈페이지(게임 칸, 바닥글, 온라인 예약 1단계·전화 안내) 17개 컴포넌트를 같은 Storybook에서 보고 axe로 검사한다. 그리지 못한 스토리도 검사 실패로 알린다.
- 손님 온라인 예약: 홍보 사이트 `/reservation`에서 매장·날짜·인원을 고르면 빈 시간을 보여 주고, 예약하면 빈 테이블을 배정해 바로 확정한다(12~20시 30분 단위, 오늘부터 14일, 8명까지). 개인정보 수집·이용 동의를 받고, 같은 번호로 그날 같은 매장의 두 번째 예약은 받지 않는다. 홍보 사이트 서버가 토큰(`BOOKING_API_TOKEN`)으로 백오피스 예약 API(`/api/booking/*`)를 부르며, 설정이 없으면 매장 전화번호를 안내한다.
- 테이블 관리와 예약 배정: 매장 관리 > 매장 메뉴 > 테이블에서 매장 테이블(이름·좌석)을 더하고 끈다. 예약은 테이블 하나를 2시간 쓰고, 직원 예약 폼은 자동 배정(가장 작은 빈 테이블)·배정 안 함·직접 고르기 중 하나다. 예약 목록에 테이블과 `온라인` 배지를 보인다(마이그레이션 `0005_tables_online_booking`).
- Storybook 10: 공통 UI 부품 34개의 스토리(`packages/ui/src/components/*.stories.tsx`, `pnpm storybook`). a11y 애드온으로 axe 결과를 보고, CI가 Storybook을 빌드해 모든 스토리를 axe로 검사한다(`pnpm test:stories`).
- 편집 폼의 낙관적 잠금: 예약·게임·매장·직원·재고를 고치는 창은 연 시점의 행 버전으로 저장해, 그사이 다른 직원이 고친 내용(예: 같은 예약의 인원과 메모)을 덮어쓰지 않고 "이 창을 연 뒤 다른 직원이 … 먼저 바꿨습니다"로 알린다. 15초 자동 갱신이 열린 창의 버전을 바꾸지 않는다(마이그레이션 `0004_edit_versions`).
- 키오스크 오프라인 안내: 태블릿의 인터넷이 끊기면 화면 위에 알리고, 그사이 누른 이동·예약 확인·대기 등록은 다시 연결되면 이어서 보낸다(Next.js `experimental.useOffline`). 끊긴 채 새로 열면 서비스 워커가 브라우저 오류 화면 대신 안내 화면을 보여 주고, 연결되면 처음 화면으로 돌아간다. 끊긴 동안 대기 등록을 보내면 보내는 동안 '뒤로'를 막아, 떠난 손님의 등록이 나중에 들어가지 않게 한다.
- 백오피스·키오스크 오류 모니터링(Sentry): 서버·화면 오류와 `logError` 운영 오류(백오피스 연결 실패 등, 10분에 한 번)를 보낸다. 세 앱이 같은 개인정보 규칙을 쓰도록 `packages/monitoring`으로 모았다. DSN을 넣어야 동작한다.
- 보관 기간: 손님 예약·대기 90일, 변경 이력 2년(달력 기준)이 지나면 하루 한 번 1000줄씩 나눠 지운다(`/api/cron/retention`, `db:prune`).
- DB 백업·복원 스크립트(`db:backup`, `db:restore`, pg_dump 형식, 백업 파일은 이 계정만 읽는 0600)와 CI의 복원 시험(백업한 DB를 새로 복원해 모든 표가 같고 마이그레이션이 다시 돌지 않는지).
- 백오피스·키오스크 공개 데모: `NEXT_PUBLIC_DEMO_MODE=1` 배포는 데모 전용 DB를 모든 서버 함수가 함께 쓰고 30분마다 처음 상태로 되돌리며(`DATABASE_URL`이 있으면 그 PostgreSQL, 공개 데모는 Neon 무료 DB. 없으면 `/api/demo/db` 한 곳에 둔 메모리 DB), 로그인 화면의 데모 계정 버튼과 안내 띠를 보인다([docs/demo.md](docs/demo.md)).

### 수정

- 접근성: 칸 오류(`FieldError`)와 폼 오류(`FormErrorAlert`)가 오류가 날 때 새로 생기던 알림 영역을 처음부터 두고 내용만 바꾼다(화면 낭독기가 바뀐 내용을 읽도록, 비어 있을 때는 자리를 차지하지 않음). 백오피스 대화상자 폼 8개는 제출할 때 폼 전체가 아니라 입력 칸만 다시 그려, 폼 오류 영역이 실제로 남고 제출 버튼의 초점도 사라지지 않는다. 온라인 예약의 검색 결과(빈 시간 수·없음)도 처음부터 있는 상태 영역으로 알린다.
- 접근성(스토리 axe 검사에서 찾음): destructive 버튼·배지의 글자 대비가 4.0:1이던 것을 테마 `--destructive`를 red-700으로 바꿔 약 5.3:1로(예약 취소·폐점 확인 창의 버튼 등). Combobox의 아이콘 버튼(목록 열기·지우기)에 이름이 없고 목록이 열린 동안 화면 낭독기에서 숨겨진 채 초점을 받던 것(이름을 주고 탭 순서에서 뺌), Pagination 이전·다음의 보이는 기본 글자가 영어(Previous·Next)라 한국어 접근 이름과 어긋날 수 있던 것, 알림 영역 이름이 영어(Notifications)로 읽히던 것.
- 두 관리자가 동시에 서로를 퇴사·강등하면 재직 중인 관리자가 0명이 될 수 있던 문제. 관리자 줄을 잠근 뒤 확인한다.
- 입력 오류가 난 대화상자를 닫았다 다시 열면 지난 입력과 오류가 남던 문제. 창을 열 때마다 새로 시작한다.

### 바뀜

- Lighthouse CI가 온라인 예약 화면(`/reservation`)도 검사한다.
- 화면 코드 구조를 Feature-Sliced Design 2.1과 Steiger 검사에 맞췄다. `views` → `_pages`, 레이아웃·오류 화면·전역 스타일은 `_app`으로 옮기고, Next.js의 `src/app`은 다시 내보내기만 한다. 한 화면에서만 쓰던 위젯·기능은 그 화면 슬라이스로 옮겼다. 엔티티의 zod 검증은 `index.server.ts`, 표시 컴포넌트는 `index.ts`로 내보낸다. `pnpm lint`가 Steiger도 돌린다.
- 백오피스의 키오스크 API 구현을 `src/server/kiosk/routes`로 옮겼다(라우트 파일은 다시 내보내기만 한다).

## [0.2.0] - 2026-11-16

v1.0.0 런칭을 가정하고 다시 점검해 나온 문제를 고쳤습니다.

### 보안

- 틀린 비밀번호 요청을 한꺼번에 보내면 로그인 잠금(15분 안에 5번)이 걸리지 않던 문제. 실패를 쿼리 하나로 센다.
- 임시 비밀번호의 글자가 고르게 뽑히지 않던 문제(`crypto.randomInt`).

### 추가

- 카운터에 열어 둔 예약·대기 화면이 15초마다 다시 받아, 키오스크의 대기 등록과 도착 알림을 새로고침 없이 보여 주고 화면 낭독기에 알린다(`@avocado/ui/hooks/use-auto-refresh`).
- 키오스크 시작 화면의 "지금 바로 이용 가능" 수를 1분마다 다시 받는다. 연결이 끊겼던 화면도 다음 갱신 때 돌아온다.
- 백오피스·키오스크 화면의 axe 자동 접근성 검사(`e2e/a11y.spec.ts`)와 등록 폼 더블 클릭 E2E.

### 수정

- 56일 기록이 약 12만 5천 건을 넘으면 통계 화면이 `RangeError`로 멈추던 문제.
- 재고 수정·제외와 대여가 겹치면 보유보다 이용 중이 많아지던 문제, 예약·대기 상태 변경이 겹치면 나중 것이 앞의 변경(입장 처리 등)을 덮던 문제.
- 접근성: 키오스크 대기 등록 폼의 오류 문구 연결과 초점 이동, 처음부터 있는 알림 영역, 숫자 패드, 숨긴 차트가 받던 초점(대신 차트의 표가 키보드 초점을 받으면 차트 위에 보임), 목록 항목 역할, 보이는 글자와 접근 이름, 사이드바 랜드마크, 가로로 넘치는 표의 키보드 스크롤, 로그인·비밀번호 화면 제목, 키오스크 확대 허용과 명도 대비.
- 키오스크가 운영에서 설정이 빠지면 개발 기본값(강남점, localhost)으로 동작하던 문제. 빠진 이름을 로그로 남긴다.
- 키오스크의 예약 조회 결과·대기표가 90초 동안 남던 문제(30초 뒤 경고하고, 연장하지 않으면 처음 화면으로).
- 키오스크가 경고 없이 처음 화면으로 돌아가던 문제(KWCAG 6.2.1). 돌아가기 20초 전 "곧 처음 화면으로 돌아갑니다" 창과 '계속 보기'로 몇 번이든 연장한다.
- 노쇼를 확인하는 사이 예약 시각이 미래로 바뀌어도 노쇼로 처리되던 문제, 자동 갱신으로 보이는 매장이 바뀌면 열린 등록 창이 새 매장으로 저장할 수 있던 문제(리뷰 반영).
- 공통 UI 패키지가 앱과 다른 Next.js 버전을 따로 설치하던 문제, 알림(sonner)만 OS 다크 모드를 따르던 문제.
- 문서: 퇴사자 쿠키 처리 설명(없는 함수를 가리킴), 홍보 사이트의 옛 글꼴 설명.

### 성능

- 지난 이용 기록을 모두 읽어 메모리에서 나누던 것을 DB에서 거르고 나눠 읽는다.

### 0.1.0 이후 그 밖의 변경

- 홍보 사이트: 공간 스크롤 연출, 웹 폰트(고운돋움·Comfortaa), Noto 아보카도 파비콘·로고, Web Vitals·PostHog 방문 통계, Sentry 지연 로딩, PR 미리보기 배포 끄기.
- 키오스크 응답 계약을 zod 스키마로 확인, 입력 칸 오류·도움말 연결, 폼 대화상자 공통화, 접근성 린트와 성능 예산(size-limit, Lighthouse CI).
- 백오피스·런처 글꼴 Geist, README 화면과 키오스크 흐름 GIF 다시 찍기, 외부 자료 출처.

## [0.1.0] - 2026-11-10

첫 릴리스: 백오피스, 가맹점 런처(키오스크), 홍보 사이트. 자세한 내용은 [릴리스 노트](https://github.com/ryushin01/avocado-monorepo/releases/tag/v0.1.0)에 있습니다.

[Unreleased]: https://github.com/ryushin01/avocado-monorepo/compare/v1.6.2...HEAD
[1.6.2]: https://github.com/ryushin01/avocado-monorepo/compare/v1.6.1...v1.6.2
[1.6.1]: https://github.com/ryushin01/avocado-monorepo/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/ryushin01/avocado-monorepo/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.4.4...v1.5.0
[1.4.4]: https://github.com/ryushin01/avocado-monorepo/compare/v1.4.3...v1.4.4
[1.4.3]: https://github.com/ryushin01/avocado-monorepo/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/ryushin01/avocado-monorepo/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/ryushin01/avocado-monorepo/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.3.3...v1.4.0
[1.3.3]: https://github.com/ryushin01/avocado-monorepo/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/ryushin01/avocado-monorepo/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/ryushin01/avocado-monorepo/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.8...v1.3.0
[1.2.8]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.7...v1.2.8
[1.2.7]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.4...v1.2.5
[1.2.4]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.3...v1.2.4
[1.2.3]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/ryushin01/avocado-monorepo/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ryushin01/avocado-monorepo/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ryushin01/avocado-monorepo/compare/v0.2.0...v1.0.0
[0.2.0]: https://github.com/ryushin01/avocado-monorepo/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ryushin01/avocado-monorepo/releases/tag/v0.1.0
