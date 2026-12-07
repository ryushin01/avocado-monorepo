// 홍보 사이트 루트 레이아웃: 본문 바로가기, 메뉴용 유형 목록 공급, 바닥글, 방문 통계 보고를 모든 화면에 둡니다.
import { SkipLink } from "@avocado/ui/components/skip-link";
import type { Metadata } from "next";

import { CATEGORY_INFO } from "@avocado/domain/catalog";

import { SiteFooter } from "@/widgets/site-footer";
import { SiteMenuProvider } from "@/widgets/site-header";
import { BRAND, SHARE_IMAGE, siteUrl } from "@/shared/config";
import { Pageviews, WebVitals } from "@/shared/lib/analytics";

// 영문·숫자 글꼴(가변 굵기)과 앱 CSS
import "@fontsource-variable/quicksand/wght.css";
import "../styles/globals.css";

// 사이트 기본 제목·설명·공유 미리보기. 화면마다 title을 주면 "제목 | 사이트 이름"으로 바뀝니다.
export const metadata: Metadata = {
  // 상대 주소(canonical 등)를 절대 주소로 바꿀 기준입니다.
  metadataBase: new URL(siteUrl()),
  title: { default: BRAND.name, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: BRAND.name,
    title: BRAND.name,
    description: BRAND.description,
    url: "/",
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
};

export function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // 한국어 문서임을 알립니다(화면 낭독기 발음, 번역 안내).
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col break-keep bg-page">
        {/* 키보드 사용자를 위한 본문 바로가기 */}
        <SkipLink />
        {/* 메뉴가 클라이언트 컴포넌트라, 서버가 읽은 유형 목록을 Context로 건넵니다. */}
        <SiteMenuProvider categories={CATEGORY_INFO.map(({ key, label }) => ({ key, label }))}>
          <div className="flex flex-1 flex-col">{children}</div>
        </SiteMenuProvider>
        <SiteFooter />
        {/* 화면에는 아무것도 그리지 않고 방문 통계로 속도 지표·화면 이동만 보고합니다. */}
        <WebVitals />
        <Pageviews />
      </body>
    </html>
  );
}
