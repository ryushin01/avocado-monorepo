# 아키텍처

저장소 전체가 어떻게 나뉘고 서로 어떻게 부르는지 적습니다. 백오피스 안쪽(도메인 모델, 권한, API, 렌더링 규칙)은 [apps/admin/docs/architecture.md](../apps/admin/docs/architecture.md), 설계 판단과 알려진 한계는 [design.md](design.md), 호출 순서는 [sequence-diagrams.md](sequence-diagrams.md), 결정 기록은 [adr/](adr/001-nextjs-monorepo-separate-apps.md)에 있습니다.

## 구성

```mermaid
flowchart LR
  staff["본사·매장 직원"] --> admin
  guest["매장 손님"] --> launcher
  visitor["일반 방문자"] --> web

  subgraph apps["apps"]
    admin["admin: 백오피스 화면 + 서버 액션 + API (:3000)"]
    launcher["launcher: 키오스크 (:3001)"]
    web["web: 홍보 사이트·온라인 예약 (:3002)"]
  end

  launcher -- "서버 액션 → 기기 토큰으로 키오스크 API" --> admin
  web -- "서버 액션 → 예약 토큰으로 온라인 예약 API" --> admin
  admin --> db[("PostgreSQL (개발·테스트는 PGlite)")]

  subgraph packages["packages"]
    ui["ui: shadcn/ui 컴포넌트·테마·Storybook"]
    domain["domain: 카탈로그·썸네일·키오스크 계약(zod)"]
    logger["logger: 서버 오류 로그"]
    monitoring["monitoring: Sentry 공통 설정"]
    config["config: tsconfig·ESLint·정적 데모 도구"]
  end

  apps -.-> packages
```

| 위치                  | 역할                                                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `apps/admin`          | 백오피스. 화면(FSD), 서버 코드 `src/server`, DB `src/db`(Drizzle 스키마·마이그레이션·시드), 키오스크·온라인 예약 API 라우트 |
| `apps/launcher`       | 매장 키오스크. DB에 직접 닿지 않고 백오피스 키오스크 API만 읽음                                                             |
| `apps/web`            | 프랜차이즈 홍보 사이트. 정적 페이지는 `@avocado/domain/catalog`, 예약은 백오피스 온라인 예약 API                            |
| `packages/ui`         | shadcn/ui(Base UI) 컴포넌트와 공통 테마(`src/styles/globals.css`), 세 앱 스토리를 모은 Storybook                            |
| `packages/domain`     | 카탈로그 데이터·이미지(`assets`), 공통 타입, 키오스크 계약 `@avocado/domain/kiosk`                                          |
| `packages/logger`     | 서버 오류 로그(쿼리 값 가리기)                                                                                              |
| `packages/monitoring` | 세 앱 공통 Sentry 설정(개인정보 제거)과 지연 로더                                                                           |
| `packages/config`     | tsconfig·ESLint(FSD 경계 규칙)와 정적 데모 빌드 도구(`static-demo/`)                                                        |

## 경계와 규칙

- **세 앱을 따로 배포하고, 백오피스의 화면과 백엔드는 나누지 않습니다.** 근거는 [DEPLOYMENT.md](DEPLOYMENT.md#배포-단위)와 [ADR 001](adr/001-nextjs-monorepo-separate-apps.md).
- **DB는 백오피스만 씁니다.** 런처와 홍보 사이트는 각자 서버에만 둔 백오피스 주소·토큰(`BACKOFFICE_URL`, `KIOSK_API_TOKEN`, `BOOKING_API_TOKEN`)으로 API를 부르고, 브라우저는 백오피스 주소를 모릅니다.
- **화면 코드는 Feature-Sliced Design v2.1**입니다. `_app → _pages → widgets → features → entities → shared` 순서로만 가져오고 슬라이스 밖에서는 공개 API(`index.ts`, `index.server.ts`)만 씁니다. `src/app`의 라우트 파일은 다시 내보내기만 합니다. ESLint(`packages/config/eslint-fsd.mjs`)와 Steiger(앱마다 `steiger.config.mjs`)가 `pnpm lint`에서 검사합니다.
- **외부 입력은 zod로 검증합니다.** 키오스크 API 응답의 계약은 `@avocado/domain/kiosk`에 있고, 서버 액션의 폼 입력도 같은 방식입니다.
- **빌드는 Turborepo**(`turbo.json`)가 의존 순서와 캐시를 맡습니다. 원격 캐시는 쓰지 않습니다.

## 실행 모드

| 모드      | 켜는 법                                     | 데이터                                                                                                          |
| --------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 개발      | `pnpm dev`                                  | 백오피스가 PGlite(`apps/admin/.data`)에 개발 시드를 넣고 시작. `.env` 불필요                                    |
| 미리보기  | `pnpm preview`                              | 세 앱 프로덕션 빌드, 메모리 PGlite + 개발 시드                                                                  |
| 서버 운영 | `DATABASE_URL` 등 환경 변수(DEPLOYMENT)     | PostgreSQL                                                                                                      |
| 정적 데모 | `build:static`(`NEXT_PUBLIC_STATIC_DEMO=1`) | 서버 없이 브라우저만으로 동작. 백오피스는 브라우저 PGlite(IndexedDB), 키오스크·예약은 브라우저 안 가짜 백오피스 |

정적 데모 빌드는 `src/app`의 `*.demo.tsx` 라우트만 쓰고, 화면·서버 액션·저장소 코드는 그대로 둔 채 서버 연결만 브라우저용으로 바꿉니다(`packages/config/static-demo`, `@avocado/ui/static-demo`, `apps/admin/src/static-demo`). 공개 데모(Cloudflare Pages)는 이 모드이고 세 데모는 서로 이어지지 않습니다. 자세한 것은 [demo.md](demo.md).

## 품질 게이트

`pnpm check`(`scripts/check.mjs`) = static(감사·서식·CSS 린트·타입·린트·커버리지) → build(빌드·번들 예산) → lhci → e2e → stories → visual. CI(`.github/workflows/ci.yml`)도 같은 단계를 작업으로 나눠 부르고 `check` 작업이 main 보호의 필수 검사입니다. 단계별 설명은 [DEVELOPMENT.md](DEVELOPMENT.md)와 [AGENTS.md](../AGENTS.md) 4절.
