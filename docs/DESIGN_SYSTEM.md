# 디자인 시스템

세 앱은 같은 컴포넌트(`packages/ui`, shadcn/ui + Base UI)를 쓰고, 색·글꼴·모양은 앱마다 CSS 사용자 속성(토큰)을 덮어써 다르게 보입니다. 공통 값은 `packages/ui/src/styles/globals.css`, 앱별 값은 `apps/<앱>/src/_app/styles/globals.css`에 있습니다. 컴포넌트 추가·폼·차트 규칙은 [conventions.md](conventions.md)에 있습니다.

## 토큰

공통 테마는 shadcn/ui 기본 토큰(`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`, `--destructive`, `--chart-1~5`, `--sidebar-*`, `--radius`)을 `@theme inline`으로 Tailwind 색(`bg-primary` 등)에 잇습니다. 밝은 테마의 `--destructive`는 옅은 붉은 바탕 위 글자도 4.5:1을 넘도록 red-700 값입니다. 앱은 이 이름을 그대로 두고 값만 바꿉니다.

| 앱                       | 방향                                                                                     | 주요 값                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 백오피스 `apps/admin`    | 흑백 "콘솔"(레퍼런스: Koval SEO Console). 모서리 없는 상자, 점 무늬 바탕, 고정폭 라벨 칩 | 잉크 `--ink #111110`, 바탕 `--ground #fff`, 버튼 파스텔 `--pastel #dddcd5`, 통계 색 `--heat-1~6`·`--delta-up/down`·`--trend-previous`  |
| 키오스크 `apps/launcher` | 어두운 편집 디자인(레퍼런스: scalzodesign.be). html에 `.dark.kiosk-theme`                | 바탕 `#161616`, 글자 `#fff`, 버튼·선택 칩 `--primary #d6d1c8`, 회색 글자·테두리 `#6b6b6c`, 초점 `--ring #eaeaea`, `--radius 0.3125rem` |
| 홍보 사이트 `apps/web`   | 어두운 바탕 위 흰 패널, 주황 강조(원래 avocado 프로젝트의 색)                            | `--color-page #111`, `--color-brand-orange #ff5100`(초점 `--ring`), `--color-brand-green #76cc1c`, 버튼 `--primary #ffbc97`            |

색은 공통 패키지 값을 고치지 않고 앱 안에서만 덮어씁니다(키오스크도 공통 테마를 쓰므로).

## 글꼴

글꼴 파일은 모두 패키지나 저장소 안에 있어 외부 요청이 없습니다(오프라인 동작).

| 앱          | 본문·제목                                                                                                                        | 고정폭                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 백오피스    | DM Sans(`@fontsource-variable/dm-sans`) + 한글 Gothic A1 부분집합(`fonts/gothic-a1-*.woff2`, `scripts/fonts/build-gothic-a1.py`) | IBM Plex Mono(`@fontsource/ibm-plex-mono`) |
| 키오스크    | Geist(`geist`), 큰 제목은 Playfair Display(`@fontsource-variable/playfair-display`) + 기기 명조                                  | Geist Mono                                 |
| 홍보 사이트 | Quicksand(`@fontsource-variable/quicksand`) + 한글 나눔스퀘어라운드 부분집합("Avocado Round", 굵기 400 하나)                     | —                                          |

## 컴포넌트

`packages/ui/src/components`에 shadcn/ui 컴포넌트를 둡니다(alert, alert-dialog, avatar, badge, breadcrumb, button, card, carousel, chart, checkbox, combobox, dialog, dropdown-menu, empty, field, input, input-group, item, label, native-select, pagination, radio-group, select, separator, sheet, sidebar, skeleton, skip-link, sonner, spinner, table, tabs, textarea, tooltip). 가져오기는 `@avocado/ui/components/<이름>`, 없는 것은 `packages/ui`에서 `pnpm dlx shadcn@latest add <이름>`으로 더하고 다른 UI 라이브러리는 들이지 않습니다. 아이콘은 lucide-react입니다. CLI가 만든 파일을 고친 곳은 [conventions.md](conventions.md)에 적어 두어 다시 받을 때 덮어쓰지 않게 합니다.

## Storybook

`pnpm storybook`(포트 6006)이 공통 컴포넌트와 세 앱의 표시용 컴포넌트 스토리를 한 Storybook에 모읍니다. 앱 스토리 제목은 `백오피스/`, `키오스크/`, `홈페이지/`로 시작하고, 키오스크 스토리는 감싼 요소에 `.dark.kiosk-theme`을 겁니다. 모든 스토리는 `@storybook/addon-a11y`와 `pnpm check stories`(axe)로, 화면은 `pnpm check visual`(시각 회귀)로 검사합니다.

## 움직임

- 백오피스: 들어올 때 넘김 움직임, 칩은 마우스를 올리면 뒤집힘.
- 키오스크: 투명도를 바꾸지 않고 위치만 옮기는 움직임(대비 검사에 영향 없음), 당겨서 새로 고침 진행 표시.
- 홍보 사이트: 유형 사이 사진이 화면 가득 펼쳐지고 매장 둘러보기는 세로 스크롤만큼 옆으로 움직임. 목록 표지 → 상세 표지는 React `<ViewTransition>`.
- 세 앱 모두 `prefers-reduced-motion: reduce`이면 움직임을 끄거나 바로 바꿉니다.

## 접근성 기준(WCAG 2.2·KWCAG 2.2)

- 네이티브 요소 먼저, 모든 기능 키보드 가능, `:focus-visible` 외곽선 유지(백오피스는 모든 조작 요소에 3px 잉크 외곽선), 조작 크기 24px 이상(권장 44), 입력칸 레이블과 오류 연결(`@avocado/ui/lib/field-a11y`), 바뀌는 안내는 `role="status"`, 페이지별 `<title>`과 본문 바로가기(`skip-link`).
- 글자 대비: 모든 화면을 4.5:1로 검사합니다. **공식 예외(2026-12-23 유신 결정)**: 키오스크 개편 화면의 회색 글자 `#6b6b6c`(바탕 `#161616`, 약 3.4:1)는 레퍼런스 색 그대로 둡니다. 이 색 조합만 `packages/config/a11y-known-issues.mjs`의 `KNOWN_A11Y_ISSUES`에 적어 E2E(`apps/admin/e2e/checks.ts`, 키오스크 spec)와 Storybook 검사(`packages/ui/scripts/check-stories-a11y.mjs`)가 빼고, `color-contrast` 규칙 자체와 다른 색의 대비 위반은 그대로 실패합니다. 점검 때 이 항목은 고치지도 묻지도 않습니다. 새 예외는 사용자 결정이 있을 때만 더합니다.
- 자동 검사: `eslint-plugin-jsx-a11y`(recommended 전부), Playwright E2E의 axe, Storybook 스토리 axe.
