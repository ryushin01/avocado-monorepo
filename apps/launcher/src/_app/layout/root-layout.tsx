// 키오스크 루트 레이아웃: 글꼴, 오프라인 안내, 서비스 워커 등록을 모든 화면에 둡니다.
import { SkipLink } from "@avocado/ui/components/skip-link";
import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { OfflineNotice } from "../pwa/offline-notice";
import { RegisterServiceWorker } from "../pwa/register-service-worker";

// 제목용 세리프 글꼴(가변 굵기)과 앱 CSS
import "@fontsource-variable/playfair-display/wght.css";
import "../styles/globals.css";

// 기본 제목과 설명. 화면마다 title을 주면 그것으로 바뀝니다.
export const metadata: Metadata = {
  title: "보드게임 카페 키오스크",
  description: "매장 보유 게임을 둘러보고 예약·대기를 확인하는 손님용 화면",
};

// 태블릿 화면 폭에 맞추고 처음 배율을 1로 둡니다(확대는 막지 않음, KWCAG 1.4.4).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Geist 글꼴 변수와 어두운 키오스크 테마를 html에 겁니다.
    <html lang="ko" className={`${GeistSans.variable} ${GeistMono.variable} dark kiosk-theme h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {/* 키보드 사용자를 위한 본문 바로가기 */}
        <SkipLink />
        {/* 인터넷이 끊기면 맨 위에 안내 띠가 나타납니다. */}
        <OfflineNotice />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
