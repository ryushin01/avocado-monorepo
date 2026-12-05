# ADR-001: Next.js 16 pnpm·Turborepo 모노레포, 세 앱 분리 배포와 백오피스 화면·백엔드 통합

- 상태: 채택
- 날짜: 2026-11-10(0.1.0 첫 버전 기준)

## 1. 배경

보드게임 카페 프랜차이즈의 홍보 사이트(손님 온라인 예약 포함), 직원용 백오피스, 매장 키오스크를 하나의 포트폴리오로 보여 줘야 합니다. 세 앱이 같은 UI 컴포넌트·카탈로그 데이터·타입을 나눠 쓰고, 공개 데모는 비용 없이 돌아가야 합니다.

## 2. 검토한 대안

- 백오피스의 화면과 백엔드(API 서버)를 따로 배포
- 하나의 Next.js 앱에 세 화면 축을 모두 넣기

## 3. 결정

- pnpm workspaces + Turborepo 모노레포: `apps/admin`(백오피스), `apps/launcher`(키오스크), `apps/web`(홍보 사이트), `packages/ui`·`domain`·`logger`·`monitoring`·`config`.
- 세 앱을 각각 따로 배포하되 백오피스의 화면과 백엔드는 나누지 않습니다. 서버 컴포넌트와 서버 액션이 DB(PostgreSQL + Drizzle, 개발·테스트는 PGlite)를 직접 읽습니다.
- 런처와 홍보 사이트는 DB에 직접 접근하지 않고, 서버 액션을 거쳐 백오피스의 키오스크 API·온라인 예약 API만 부릅니다(토큰 인증).
- 화면 코드는 Feature-Sliced Design v2.1(`_app → _pages → widgets → features → entities → shared`)로 나누고 ESLint·Steiger가 검사합니다. UI는 shadcn/ui(Base UI)만 씁니다.

## 4. 선택 이유

- 화면과 백엔드를 나누려면 모든 조회·변경에 API와 인증 전달을 새로 만들어야 하는데 지금 규모에서 얻는 것이 없습니다([docs/deployment.md](../deployment.md#배포-단위)).
- 런처·홈페이지는 이미 별도 앱이라 경계가 분명하고, 브라우저가 백오피스 주소를 모르므로 CORS를 열 필요가 없습니다([docs/design.md](../design.md#아키텍처)).
- 공통 패키지로 UI·카탈로그·계약 타입(`@avocado/domain/kiosk`의 zod 스키마)을 한 곳에서 관리합니다.

## 5. 트레이드오프

- 모바일 앱이나 외부 파트너처럼 웹 밖의 소비자가 생기거나, 집계·알림처럼 수명이 다른 작업이 생기면 백엔드 분리를 다시 검토합니다. `src/server`가 화면과 경계가 나뉘어 있어 그때 옮기기 쉽습니다.
- 세 앱의 성능 예산(번들 크기, Lighthouse)과 보안 헤더를 앱마다 유지해야 합니다.
