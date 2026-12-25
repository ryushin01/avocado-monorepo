# 운영 런북

공개 데모(Cloudflare Pages 정적 데모)의 운영 절차입니다. 실제 매장 운영 배포를 한다면 [docs/DEPLOYMENT.md](DEPLOYMENT.md)를 먼저 확인합니다.

| 앱          | 주소                                       | Pages 프로젝트            |
| ----------- | ------------------------------------------ | ------------------------- |
| 홍보 사이트 | https://avocado-web-ryushin01.pages.dev/   | `avocado-web-ryushin01`   |
| 백오피스    | https://avocado-admin-ryushin01.pages.dev/ | `avocado-admin-ryushin01` |
| 키오스크    | https://avocado-kiosk-ryushin01.pages.dev/ | `avocado-kiosk-ryushin01` |

## 확인할 곳

| 무엇                       | 어디서                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 서버 오류                  | 호스팅 로그(앱 프로세스의 표준 오류에 한 줄 JSON: `service`, `event`, `path`, `digest`), Sentry(DSN을 넣었을 때) |
| 사용자가 알려 준 오류 번호 | 로그의 `digest`                                                                                                  |
| 키오스크 연결 문제         | `event`가 `backoffice_error`(401이면 토큰), `backoffice_unreachable`, `launcher_config_missing`(설정 빠짐)       |
| 보관 기간 정리             | 로그의 `retention_pruned`(지운 수), `retention_failed`(실패)                                                     |
| 배포·CI                    | `gh run list`, `gh pr checks`, `pnpm dlx wrangler@4.161.0 pages deployment list --project-name <프로젝트>`       |
| 운영 응답                  | 세 주소가 200인지 `curl -I`                                                                                      |

## 심각도

| 등급 | 예                                                    | 조치                              |
| ---- | ----------------------------------------------------- | --------------------------------- |
| 높음 | 백오피스 로그인 불가, 키오스크가 연결 안내만 표시     | 바로 원인 확인, 필요하면 되돌리기 |
| 중간 | 한 화면·기능만 오작동, 데모 DB가 임시 데이터로 대체됨 | 수정 PR                           |
| 낮음 | 문구·표시 문제                                        | 다음 배포                         |

## 되돌리기

1. Cloudflare 대시보드(Workers & Pages → 프로젝트 → Deployments)의 **All deployments** 목록에서 직전 정상 운영 배포의 점 세 개 메뉴 → **Rollback to this deployment**를 누릅니다. 앱마다 프로젝트가 따로라 문제가 있는 앱만 돌립니다. 미리보기 배포로는 돌아갈 수 없습니다.
2. 코드로 되돌릴 때는 문제 커밋을 `git revert`한 PR을 만들어 병합합니다. Deploy 워크플로가 세 앱을 다시 올립니다. 이 PR을 미루면 다음 병합 때 문제 코드가 다시 배포됩니다.
3. Vercel(서버 모드 데모)로 돌아가는 법은 [docs/DEPLOYMENT.md](DEPLOYMENT.md#vercel로-되돌리는-방법)에 있습니다.
4. DB 스키마를 바꾼 마이그레이션이 들어 있으면 코드만 되돌리지 않고 마이그레이션 영향을 먼저 확인합니다([마이그레이션 되돌리기](DEPLOYMENT.md#마이그레이션-되돌리기)).

## 자주 생기는 문제

### 데모 DB(Neon)가 응답하지 않음 (서버 모드 데모)

- 25초 안에 열리지 않거나 1분마다 하는 확인(`select 1`)이 실패하면 그 인스턴스의 메모리 PGlite(개발용 시드)로 대신하고, 1분 뒤 다시 시도합니다. 화면 위 데모 안내에 `오프라인 데이터로 표시 중`이 붙으며 조치 없이 DB가 돌아오면 이어집니다(`apps/admin/src/db/shared-guard.ts`).
- Neon 무료 요금제(저장 1GB, 계산 100 CU-시간)를 넘으면 그달 남은 기간 DB가 멈춥니다. 요금은 나가지 않습니다([docs/demo.md](demo.md#한계-서버-모드-데모)).

### 데모 요청이 끝없이 걸림 (서버 모드 데모)

- 잠금을 쥔 채 멈춘 인스턴스가 원인입니다. 잠금은 20초(`lock_timeout`), 쉬는 연결은 15초 뒤 PostgreSQL이 끊습니다. 한동안 쓰지 않아 함수와 Neon이 깨어나는 첫 요청이 몇 초 걸리는 것은 정상입니다.

### 키오스크가 연결 안내만 보임

- 데모와 개발 중에는 카탈로그 스냅숏으로 대신하고 `오프라인 데이터로 표시 중`을 띄웁니다. 실제 매장 운영이면 `BACKOFFICE_URL`, `KIOSK_API_TOKEN`, `LAUNCHER_CAFE_ID`가 맞는지 확인하고, 기기를 바꿨다면 매장 관리에서 토큰을 새로 발급합니다.

### 홍보 사이트 이미지가 깨짐(402, 서버 모드 데모)

- Vercel 무료 요금제의 이미지 변환 한도를 넘으면 `/_next/image`가 402를 돌려줍니다. 사이트 사진은 이미 줄인 webp라 `unoptimized`로 원본을 보내고, 게임 표지는 함께 배포한 썸네일로 바꿉니다([docs/demo.md](demo.md#오프라인-동작)).

### 시각 회귀가 CI에서만 실패

- 기준 이미지(`apps/admin/e2e/__screenshots__`)는 리눅스 결과물입니다. 화면을 의도해서 바꿨다면 `pnpm check visual --update-snapshots=all`로 다시 만들거나 CI `visual` 실패 결과물을 받아 커밋합니다.

### 공개 데모 데이터를 바로 되돌리고 싶음

- 정적 데모는 데이터가 방문자의 브라우저에만 있어, 시드를 넣은 지 30분이 지난 뒤 처음 여는 화면에서 처음 상태로 돌아갑니다. 즉시 필요하면 그 사이트의 브라우저 저장소(IndexedDB·localStorage)를 지우고 새로 고칩니다.
- 서버 모드 데모는 마지막으로 되돌린 뒤 30분이 지나 처음 오는 요청 때 시드로 돌아갑니다. 즉시 필요하면 Neon 대시보드에서 데모 전용 DB(`avocado-demo-db`)를 확인하거나 다음 요청을 기다립니다.

### 정적 데모 화면이 "데모 데이터를 불러오는 중…"에서 멈춤

- 백오피스는 처음 열 때 브라우저에서 PGlite(WASM)를 내려받아 마이그레이션·시드를 넣느라 몇 초 걸립니다. 계속 멈추면 브라우저 콘솔에서 CSP(`'wasm-unsafe-eval'`, `out/_headers`)와 IndexedDB 사용 가능 여부(사생활 보호 모드)를 확인합니다.

## 백업과 복원

[docs/DEPLOYMENT.md의 백업과 복원](DEPLOYMENT.md#백업과-복원)을 따릅니다. 논리 백업은 `DATABASE_URL=… pnpm --filter @avocado/admin db:backup`, 복원은 `psql "$RESTORE_DATABASE_URL" -v ON_ERROR_STOP=1 -f <백업 파일>`입니다.

## 사후 분석

문제를 수습한 뒤 원인·영향·조치를 PR 본문과 `CHANGELOG.md`에 남기고, 재발 방지 테스트를 함께 넣습니다.
