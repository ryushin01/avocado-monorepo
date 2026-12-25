# 보안 정책

## 지원 범위

avocado-monorepo는 가상 데이터를 쓰는 포트폴리오 프로젝트입니다. 세 앱(홍보 사이트·백오피스·키오스크)이 공개 데모로 떠 있으며, 보안 수정은 `main`의 최신 버전에만 합니다.

## 취약점 제보

- 저장소 Security 탭 → Report a vulnerability(비공개 제보)로 알려 주세요. 공개 이슈에 취약점 내용을 쓰지 마세요.
- 제보에는 영향 범위, 재현 순서, 확인한 버전(`package.json`의 `version`)을 포함해 주세요.

## 비밀값

- 비밀값과 `.env*`의 실제 값은 커밋하지 않고 `NEXT_PUBLIC_*` 변수에도 넣지 않습니다(클라이언트 번들에 들어갑니다).
- 이름만 적습니다. 백오피스 `DATABASE_URL`, `NEXTAUTH_SECRET`, `CRON_SECRET`, `BOOKING_API_TOKEN` / 런처 `KIOSK_API_TOKEN` / 공통 `SENTRY_AUTH_TOKEN`. 전체 목록과 설명은 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)에 있습니다.
- `.env.development`의 개발용 값(`NEXTAUTH_SECRET`, 개발 키오스크 토큰 `kio_dev_<매장 id>`)과 공개된 개발 계정 비밀번호(`avocado1234`)를 운영·데모 설정에 쓰지 않습니다. 운영 DB는 `SEED_DEMO=1`로 계정을 만들지 않고 `create-admin`으로 첫 관리자만 만듭니다.
- `apps/admin/.env.development`는 `.gitignore`의 예외(`!.env.development`)로 일부러 커밋합니다. `next dev`가 설정 없이 바로 뜨도록 `NEXTAUTH_URL`과 개발용 자리값 `NEXTAUTH_SECRET`만 두며, 운영 값과 다르고 비밀이 아닙니다. 운영에 필요한 칸은 값 없는 `.env.example`이 기준이고, 실제 값은 배포 환경에만 넣습니다.
- 공개 데모에 실제 DB나 유료 키를 넣지 않습니다. 지금의 정적 데모(Cloudflare Pages)는 비밀값 없이 브라우저만으로 돌고, 서버 모드 데모로 되돌릴 때는 전용 Neon 무료 DB와 데모 전용으로 새로 만든 값만 씁니다([docs/demo.md](docs/demo.md)).

## 인증·권한

- 백오피스 로그인은 Auth.js 4 credentials입니다. 로그인 실패 5번이면 15분 잠기고(이메일 기준), 퇴사 처리한 직원은 다음 요청부터 막힙니다.
- 키오스크 API는 기기별 토큰(`Authorization`)으로 인증하고, 인증 뒤 기기별 분당 30번 요청 제한(`rejectOverKioskLimit`, 넘으면 429)을 둡니다. 잃어버린 기기는 매장 관리에서 토큰을 폐기합니다.
- 온라인 예약 API(`/api/booking/*`)는 `BOOKING_API_TOKEN`으로 보호하고, 값이 없으면 예약을 받지 않습니다(503). 홍보 사이트의 서버가 부르며 브라우저는 백오피스 주소를 모르고 CORS도 열지 않습니다.
- 키오스크 API는 손님 이름을 가려(김*수) 보내고 전화번호는 보내지 않습니다. 변경 이력 `detail`·로그·Sentry에 비밀번호·토큰 원문·손님 정보를 넣지 않습니다.
- 외부 입력(폼, URL, 키오스크 API 응답)은 zod로 검증합니다.

## 보안 헤더

세 앱의 `next.config.ts`가 `@avocado/config/security-headers`(`packages/config/security-headers.mjs`)를 씁니다.

- `Content-Security-Policy`: `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` 등. 백오피스와 런처는 관리자가 입력한 게임 이미지 때문에 `http:`·`https:` 이미지를 허용합니다.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라·마이크·위치 끔), `Strict-Transport-Security: max-age=31536000`.
- 알려진 한계: `script-src`에 `unsafe-inline`이 남아 있습니다. nonce 방식은 Partial Prefetching과 함께 쓸 수 없어서이며, HTML을 직접 넣는 코드를 쓰지 않습니다([docs/design.md](docs/design.md#알려진-한계)).

## 개인정보와 보관

- 손님 예약·현장 대기는 90일, 변경 이력은 2년, 로그인 실패·요청 제한 횟수는 하루 뒤 지웁니다(`/api/cron/retention`, `CRON_SECRET`).
- 백업에는 손님 이름·휴대전화가 들어 있으므로 `backups/`는 git에서 제외하고 접근을 제한한 곳에 암호화해 보관합니다([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#백업과-복원)).
- Sentry는 쿠키·요청 헤더·본문·쿼리·사용자 정보·방문 기록을 보내지 않습니다(`packages/monitoring`).

## 의존성

- Dependabot PR은 그대로 병합하지 않고 같은 변경을 ryushin01 커밋으로 다시 만들어 병합합니다.
- 하위 의존성 보안 경고는 `pnpm-workspace.yaml`의 `overrides`로 고친 버전에 맞추고, CI의 `pnpm audit --prod --audit-level high`가 매번 확인합니다.
- pnpm 12의 `minimumReleaseAge`와 `allowBuilds`(설치 스크립트 허용 목록)를 지키고 잠금 파일을 지우지 않습니다.
