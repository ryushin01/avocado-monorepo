# 프랜차이즈 사이트 (`apps/web`)

avocado(Vite + React)를 Next.js + TypeScript로 옮긴 홍보 사이트입니다. 게임 데이터는 공통 카탈로그(`@avocado/domain/catalog`)를 빌드할 때 읽어 정적 페이지로 만듭니다.

| 화면        | 경로             | avocado에서                                                                                                                 |
| ----------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 홈          | `/`              | 메인: 왼쪽에 고정된 큰 사진, 오른쪽에 유형별 소개와 순위 상위 10개, 유형 사진                                               |
| 유형별 목록 | `/games/[유형]`  | 목록: 랭킹·최신·평점·난이도 순 정렬 (`?sort=`)                                                                              |
| 게임 상세   | `/game/[BGG ID]` | 상세: 순위·평점·난이도, 게임 정보. 구매처 목록 대신 매장 안내                                                               |
| 브랜드 소개 | `/about`         | 새로 추가: 브랜드 소개, 매장 둘러보기, 매장 안내(`#stores`), 가맹 문의(`#franchise`). 매장과 연락처는 가상 정보             |
| 온라인 예약 | `/reservation`   | 새로 추가: 매장·날짜·인원(`?cafe=&date=&people=`)을 고르면 빈 시간을 보여 주고, 예약하면 백오피스가 빈 테이블을 배정해 확정 |

- avocado의 로그인·회원가입·게이트웨이 화면은 홍보 사이트에 필요 없어 옮기지 않았습니다.
- 브랜드 이름·문구는 `src/shared/config/site.ts` 한 곳에 있습니다.
- 사진은 avocado 원본을 webp로 줄여 `public/images`에 넣었습니다(루트에서 `pnpm import:avocado-media`). 약 11MB → 1.2MB
- 게임 표지는 BoardGameGeek 원본 주소를 Next.js 이미지 최적화로 줄여 보냅니다(`next.config.ts`의 `images.remotePatterns`).
- avocado의 색(어두운 바탕, 흰 패널, 주황 강조색 `#ff5100`)을 `src/_app/styles/globals.css`에서 공통 테마 위에 덮어씁니다.
- 레이아웃도 avocado를 따릅니다. 데스크톱에서는 왼쪽 패널이 화면 높이로 고정되고 오른쪽만 스크롤됩니다(홈 6칸 중 2칸, 목록·상세 8칸 중 2칸). 모바일 목록·상세는 `grid` 대신 `flex`입니다. 격자 칸 안의 `sticky`는 그 칸을 벗어나지 못해 머리글이 고정되지 않기 때문입니다.
- 공간 연출은 더 현대 서울 사이트를 참고했습니다. 홈 유형 사진은 들어올 때 안쪽에서 화면 폭 가득 펼쳐지고 사진이 천천히 물러나며(`.space-reveal`), 소개 화면의 매장 둘러보기는 화면을 고정해 두고 세로 스크롤만큼 옆으로 넘어갑니다(`_pages/about/ui/store-tour.tsx`). 라이브러리 없이 CSS 스크롤 타임라인(`animation-timeline: view()`)으로 만들고 `src/_app/styles/globals.css`에 모았습니다. 지원하지 않는 브라우저와 동작 줄이기에서는 사진을 차례로 쌓은 정지 화면입니다.
- 온라인 예약은 이 사이트의 서버가 백오피스 예약 API(`/api/booking/*`)를 부릅니다(`src/shared/api/booking.ts`, 요청·응답 형태는 `@avocado/domain/booking`). 브라우저는 서버 액션만 부르므로 백오피스 주소와 토큰을 모릅니다. 운영에서는 `BACKOFFICE_URL`과 `BOOKING_API_TOKEN`(백오피스와 같은 값)이 있어야 열리고, 없으면 매장 전화번호를 안내합니다. 개발 중에는 `http://localhost:3000`을 토큰 없이 부릅니다.
  - 1단계(매장·날짜·인원)는 GET 폼이라 JS 없이도 동작하고 주소에 남습니다. 2단계(시각·연락처·동의)는 서버 액션 폼입니다. 오류는 칸에 잇고 첫 오류 칸으로 초점을 옮깁니다.
- 메뉴는 전체 화면 Sheet이고, 표지는 도착할 때까지 스켈레톤을 보여 줍니다(`entities/game/ui/game-image.tsx`).
- 유형마다 키보드용 카드 건너뛰기 링크가 있습니다. 평소에는 숨어 있다가 초점을 받으면 나타납니다.
- 검색·공유 설정은 `src/_app/seo/robots.ts`, `sitemap.ts`, `public/images/og.png`와 `src/shared/lib/page-metadata.ts`에 있습니다. 사이트 주소는 `SITE_URL`(정적 데모 빌드 `build:static`이 Cloudflare Pages 주소를 넣음), 없으면 Vercel의 운영 주소를 읽습니다(`src/shared/config/site-url.ts`). 게임 상세는 구조화 데이터(JSON-LD, schema.org `Game`·`BreadcrumbList`)도 냅니다(`src/_pages/game/model/structured-data.ts`).
- 글꼴은 한글 나눔스퀘어라운드(제목·본문, 굵기 400 하나), 영문·숫자 Quicksand입니다. 영문은 Fontsource 패키지(`@fontsource-variable/quicksand`), 한글은 쓰는 글자만 남긴 서브셋 woff2(`src/_app/styles/fonts`, `scripts/build-font.py`로 만듦)를 함께 배포하므로 빌드·실행 모두 글꼴 서버가 필요 없고 보안 헤더(`font-src 'self'`)를 바꾸지 않아도 됩니다. 영문 글꼴은 글자 묶음별 조각이라 화면에 쓰인 조각만 받습니다.
- 게임 표지 원본(BoardGameGeek `cf.geekdo-images.com`)을 받지 못하면(오프라인·원본 서버 장애) 함께 배포한 작은 썸네일(`/images/games/*.webp`)로 바꿔 보여 줍니다(`entities/game/ui/game-image.tsx`).

```bash
pnpm dev:web   # 루트에서. http://localhost:3002
```

코드는 Feature-Sliced Design을 따릅니다([docs/conventions.md](../../docs/conventions.md#프론트엔드-구조-feature-sliced-design)): `_app`(레이아웃·오류 화면·검색 설정), `_pages`(화면과 홈의 캐러셀·유형 소개), `widgets`(머리글·메뉴·바닥글), `entities/game`, `shared/api`(백오피스 예약 API, 서버 전용), `shared/config`, `shared/lib`.
