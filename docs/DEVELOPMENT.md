# 개발 가이드

## pnpm

pnpm 버전은 루트 `package.json`의 `packageManager`(`pnpm@12.16.1`)로 고정되어 있습니다. `pnpm -v`가 12보다 낮으면 먼저 올려 주세요. pnpm 9는 이 버전으로 자동 전환하지 않습니다.

```bash
npm install -g pnpm@12.16.1
```

특정 앱·패키지에서만 실행할 때는 `--filter`를 씁니다. 예: `pnpm --filter @avocado/admin test`

의존성을 추가할 때도 그것을 쓰는 앱·패키지에 추가합니다. 예: `pnpm --filter @avocado/web add <패키지>`. pnpm은 각 패키지가 `package.json`에 선언한 의존성만 가져올 수 있게 하므로, 루트에 설치돼 있다고 다른 곳에서 쓸 수 있는 것이 아닙니다. 내부 패키지는 `"workspace:*"`로 연결합니다.

pnpm 12는 공개된 지 하루가 안 된 패키지 버전을 설치하지 않습니다(`minimumReleaseAge`, 공급망 공격 대비). 의존성 범위에 맞는 더 오래된 버전이 없을 때만 pnpm이 그 버전을 `pnpm-workspace.yaml`의 `minimumReleaseAgeExclude`에 적습니다. 하루가 지나면 그 항목은 지워도 됩니다.

## 런처 설정

런처는 매장마다 환경 변수로 어느 백오피스·매장을 볼지 정합니다(`apps/launcher/.env.example`). 기본값은 개발 중에만 쓰고, 운영(`next start`)에서는 기본값 없이 빠진 변수를 `launcher_config_missing` 로그로 남기며 손님에게는 연결 안내를 보여 줍니다.

| 변수               | 기본값(개발 중)            | 설명                                                                                                                                                           |
| ------------------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BACKOFFICE_URL`   | `http://localhost:3000`    | 백오피스 주소                                                                                                                                                  |
| `LAUNCHER_CAFE_ID` | `c_gangnam`                | 이 키오스크가 놓인 매장                                                                                                                                        |
| `KIOSK_API_TOKEN`  | `kio_dev_c_gangnam` (예시) | 이 기기의 키오스크 토큰. 백오피스 매장 관리 > 키오스크 토큰에서 매장·기기마다 발급합니다. 운영에서는 필수, 개발 DB에는 매장마다 `kio_dev_<매장 id>`가 있습니다 |

런처가 백오피스에서 받는 응답은 `packages/domain/src/kiosk.ts`의 zod 스키마(`KioskCafeGamesSchema` 등)로 확인합니다. 타입도 이 스키마에서 `z.infer`로 만들어 백오피스와 런처가 같은 계약을 씁니다. 성공(2xx) 응답의 본문이 스키마와 다르면 런처가 `backoffice_invalid_response`를 기록하고 연결 문제(`unreachable`)로 안내합니다. 오류 응답은 이 로그 없이 상태 코드대로 처리합니다. 404는 `not-found`, 그 밖의 4xx는 `rejected`(401·403 제외)이고, 401·403·5xx는 `backoffice_error`를 남깁니다. 오류 본문은 형식이 맞을 때만 함께 넘깁니다.

## 스크립트

| 명령                                                                     | 설명                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                                               | 세 앱을 모두 띄움 (DB 설치 불필요, 처음 실행 때 시드 데이터를 넣음)                                                                                                                                                                          |
| `pnpm dev:admin`                                                         | 백오피스만                                                                                                                                                                                                                                   |
| `pnpm dev:launcher`                                                      | 런처와 런처가 읽는 백오피스                                                                                                                                                                                                                  |
| `pnpm dev:web`                                                           | 홍보 사이트만                                                                                                                                                                                                                                |
| `pnpm build`                                                             | 모든 앱 프로덕션 빌드                                                                                                                                                                                                                        |
| `pnpm preview`                                                           | 세 앱을 빌드한 뒤 프로덕션 모드로 띄움. `.env` 없이 앱별 `preview` 스크립트가 로컬 전용 값(메모리 PGlite, `SEED_DEMO=1`, 개발용 키오스크 토큰)을 넣음. 운영·데모 배포에는 쓰지 않음                                                          |
| `pnpm check`                                                             | CI와 같은 검사를 차례로(`static` 감사·타입·린트·커버리지 → `build` 빌드·번들 예산 → `lhci` → `e2e` → `stories` → `visual`). `pnpm check <단계> [인자]`로 한 단계만(예: `pnpm check e2e --shard=1/2`). 단계 설명은 `scripts/check.mjs`        |
| `pnpm check visual`                                                      | 시각 회귀(세 앱 주요 화면 + 모든 스토리). 기준 이미지가 리눅스 결과물이라 macOS에서는 Playwright 공식 Docker 이미지 안(tmpfs, 저장소는 붙이기만)에서 설치·빌드해 돕니다. 기준 이미지 새로 만들기: `pnpm check visual --update-snapshots=all` |
| `node scripts/coverage-report.mjs [--update]`                            | 커버리지 표와 기준 비교(`pnpm test:coverage` 뒤). `--update`는 커버리지가 오른 뒤 기준선을 올릴 때만                                                                                                                                         |
| `pnpm load:api http://localhost:<포트> [초] [동시]`                      | 로컬 백오피스 API 부하 측정(키오스크·예약 읽기 API의 초당 요청·p50/p95/p99). 운영·데모 주소에는 쓰지 않음                                                                                                                                    |
| `pnpm typecheck`                                                         | 모든 앱·패키지 타입 검사                                                                                                                                                                                                                     |
| `pnpm lint`                                                              | ESLint, Steiger(FSD 폴더 구조·공개 API)                                                                                                                                                                                                      |
| `pnpm lint:css` / `pnpm format` / `pnpm format:check`                    | CSS 린트(Stylelint) / Prettier로 고치기 / 서식 검사                                                                                                                                                                                          |
| `pnpm storybook` / `pnpm build-storybook` / `pnpm test:stories`          | Storybook(포트 6006) / 정적 빌드(`packages/ui/storybook-static`) / 모든 스토리 axe 검사                                                                                                                                                      |
| `pnpm --filter <앱> build:static` / `deploy:static`                      | 정적 데모 빌드(`out/`, `NEXT_PUBLIC_STATIC_DEMO=1`) / Cloudflare Pages에 올리기(wrangler OAuth, `docs/DEPLOYMENT.md`)                                                                                                                        |
| `pnpm --filter <앱> size`                                                | 앱 번들 예산 검사(`apps/<앱>/.size-limit.json`, 빌드 뒤)                                                                                                                                                                                     |
| `pnpm --filter @avocado/admin db:generate` / `db:reset` / `create-admin` | 스키마를 고친 뒤 마이그레이션 만들기 / 개발 DB(`.data/pglite`) 지우기 / 운영 DB에 첫 관리자 만들기                                                                                                                                           |
| `pnpm --dir apps/admin screenshots`                                      | README 화면과 키오스크 흐름 GIF 다시 만들기(개발용 시드)                                                                                                                                                                                     |
| `pnpm test`                                                              | 단위·컴포넌트 테스트 (Vitest)                                                                                                                                                                                                                |
| `pnpm test:coverage`                                                     | 단위 테스트 + 커버리지 (앱마다 `coverage/`)                                                                                                                                                                                                  |
| `pnpm e2e`                                                               | E2E 테스트 (백오피스, 키오스크용 런처, 홈페이지를 함께 띄움). `offline.spec.ts`는 외부 요청을 모두 막고 세 앱의 모든 라우트·주요 상태를 axe와 함께, `deployed-offline.spec.ts`는 서버 쪽 외부가 끊긴 데모 배포본을 검사                      |
| `pnpm --filter @avocado/admin db:backup` / `db:restore` / `db:prune`     | DB 백업(pg_dump 형식) / 개발용 DB로 복원 / 보관 기간이 지난 기록 지우기 (`docs/DEPLOYMENT.md`)                                                                                                                                               |
| `pnpm import:avocado-images`                                             | avocado 데이터의 게임 이미지를 내려받아 128px webp 썸네일 생성 (`packages/domain/assets`). 있는 파일은 건너뜀                                                                                                                                |
| `pnpm import:avocado`                                                    | avocado 데이터로 카탈로그 다시 생성 (`packages/domain/data/catalog.json`)                                                                                                                                                                    |
| `pnpm import:avocado-media`                                              | avocado 사진·10위권 배지를 홍보 사이트용으로 다시 생성 (`apps/web/public/images`). 파비콘·앱 아이콘(아보카도 로고)은 건드리지 않음                                                                                                           |

`next dev`가 `AGENTS.md`에 넣던 영어 안내 블록은 각 앱의 `next.config.ts`의 `agentRules: false`로 꺼 두었고, 그 내용은 `AGENTS.md` 맨 위에 한국어로 적었습니다.

## CI

`main` 푸시와 PR마다 GitHub Actions가 `pnpm check`의 단계를 작업으로 나눠 병렬로 실행하고, 마지막 `check` 작업이 결과를 모읍니다(`.github/workflows/ci.yml`). 실패한 작업만 리포트·차이 이미지를 7일간 올리고, 커버리지 표는 작업 요약에 씁니다. PR 리뷰는 CodeRabbit이 합니다(`.coderabbit.yaml`, GitHub에 앱 설치 필요).

- 작업 순서: `changes`(문서만 바뀌면 건너뜀) → `static`(감사·서식·CSS 린트·타입·린트·커버리지, PR은 `--affected`) · `build`(빌드·번들 예산) → `e2e`(2개로 샤딩) · `lighthouse` · `visual`(Playwright 공식 이미지 안) · `stories` → `check`(모두 모아 판정, main 보호의 필수 검사 이름).
- 캐시: pnpm, `.turbo/cache`(빌드 결과를 E2E·Lighthouse·시각 회귀가 다시 씀), `.next/cache`, Playwright 브라우저. 원격 캐시는 쓰지 않습니다.

## 데이터 가져오기

avocado 데이터가 바뀌면 `import:avocado-images` → `import:avocado` 순서로 실행합니다. 둘 다 기본으로 이 저장소 옆의 `../avocado-master`를 읽고, 다른 위치라면 경로를 인자로 넘기세요.

```bash
pnpm import:avocado-images /path/to/avocado
pnpm import:avocado /path/to/avocado/public/data
pnpm import:avocado-media /path/to/avocado   # 홍보 사이트 사진
```

카탈로그 이미지는 `packages/domain/assets`에만 커밋합니다. 각 앱의 `dev`·`build` 스크립트가 맨 앞에서 자기 `public/images`로 복사합니다(복사본은 git 제외).

## 품질 예산

- **접근성 린트:** `@avocado/config/eslint-next`가 `eslint-config-next`의 jsx-a11y 플러그인에서 recommended 규칙을 모두 켭니다(Next 기본은 몇 개만). 가로 스크롤용 `role="region"` + `tabIndex={0}`은 허용합니다.
  - `packages/ui`의 shadcn/ui 원본 부품(`label.tsx`, `input-group.tsx`)은 CLI로 다시 받으면 덮어써지므로 파일 대신 `packages/ui/eslint.config.mjs`에서 예외로 둡니다.
  - 백오피스의 사용량 히트맵(APG 그리드, 칸이 초점을 받음)과 로그인 화면의 첫 입력란 `autoFocus`는 그 줄에만 이유를 남기고 예외로 둡니다.
- **번들 크기:** `pnpm --filter <앱> size`가 gzip 크기 예산을 넘으면 실패합니다. 홍보 사이트 전체 JS 450 kB·CSS 70 kB, 백오피스 JS 716 kB·CSS 22.2 kB, 키오스크 JS 352 kB·CSS 21 kB이고 기준은 앱마다 `.size-limit.json`에 있습니다(`pnpm check build`가 세 앱을 함께 봄).
- **번들 분석:** `pnpm analyze:web`(또는 `analyze:admin`·`analyze:launcher`)이 Turbopack 내장 분석기(`next analyze`)를 띄웁니다. Turbopack 앱이라 webpack 전용 `@next/bundle-analyzer`는 쓰지 않으며 빌드 결과는 바꾸지 않습니다. 화면 없이 결과 파일만 만들려면 `pnpm --filter @avocado/web exec next analyze --output`입니다.
- **Lighthouse:** `pnpm --filter @avocado/web lhci`가 첫 화면·카테고리·게임 상세·소개를 데스크톱 기준 3번씩 재서 성능 90·접근성 100·권장 사항 95·SEO 90점, LCP 2.5초·TBT 200ms·CLS 0.1 이하인지 확인합니다. 기준은 `apps/web/lighthouserc.json`에 있습니다.

두 검사 모두 프로덕션 빌드가 먼저 있어야 하며, CI는 `pnpm build` 뒤에 돌립니다.
