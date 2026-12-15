// 모든 화면의 가장 바깥 틀: 한국어 문서 선언, 본문 바로가기, 사이드바 상태 복원, 알림(토스트).
import { SkipLink } from "@avocado/ui/components/skip-link";
import type { Metadata } from "next";
import { SidebarStateScript, SidebarWidthScript } from "@avocado/ui/components/sidebar";
import { Toaster } from "@avocado/ui/components/sonner";

// 글꼴은 패키지(Fontsource, OFL)에 든 파일을 함께 배포해 빌드·실행 모두 외부 글꼴 서버 없이 동작합니다.
// 영문·숫자 본문·제목은 DM Sans, 한글은 Gothic A1 서브셋(styles/globals.css), 라벨·경로 칩은 IBM Plex Mono(글꼴 이름은 globals.css의 --font-*)입니다.
import "@fontsource-variable/dm-sans/wght.css";
// IBM Plex Mono는 굵기별 묶음(400.css) 대신 부분집합을 직접 불러온다. 5.3.2부터 묶음에 상자 그리기 문자(symbols2)가 붙어
// CSS 예산(22.2 kB)을 넘기므로, 쓰지 않는 symbols2만 빼고 이전과 같은 부분집합·순서를 유지한다.
import "@fontsource/ibm-plex-mono/cyrillic-ext-400.css";
import "@fontsource/ibm-plex-mono/cyrillic-400.css";
import "@fontsource/ibm-plex-mono/vietnamese-400.css";
import "@fontsource/ibm-plex-mono/latin-ext-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/cyrillic-ext-500.css";
import "@fontsource/ibm-plex-mono/cyrillic-500.css";
import "@fontsource/ibm-plex-mono/vietnamese-500.css";
import "@fontsource/ibm-plex-mono/latin-ext-500.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "../styles/globals.css";

// 화면 제목(<title>)의 기본값. 화면마다 자기 제목으로 덮어씁니다.
export const metadata: Metadata = {
  title: "보드게임 카페 백오피스",
  description: "보드게임 카페 프랜차이즈 운영 백오피스",
};

export function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {/* 키보드 사용자가 반복되는 메뉴를 건너뛰고 본문으로 가는 링크입니다. */}
        <SkipLink />
        {/* 저장된 사이드바 너비·열림 상태를 첫 그림 전에 적용해 화면이 깜빡이지 않게 합니다. */}
        <SidebarWidthScript />
        {children}
        <SidebarStateScript />
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
