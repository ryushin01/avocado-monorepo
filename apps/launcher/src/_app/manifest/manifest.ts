// 설치형 앱(PWA) 정보입니다. 매장 태블릿에서 홈 화면에 추가하면 주소창 없이 전체 화면으로 열립니다.
import type { MetadataRoute } from "next";

export function manifest(): MetadataRoute.Manifest {
  return {
    name: "보드게임 카페 키오스크",
    short_name: "키오스크",
    description: "매장 보유 게임을 둘러보고 예약·대기를 확인하는 손님용 화면",
    lang: "ko",
    // 홈 화면 아이콘으로 열 때 시작 주소
    start_url: "/",
    // 주소창·상태 표시줄 없이 화면 전체를 씁니다.
    display: "fullscreen",
    // 앱을 여는 순간의 바탕색과 상태 표시줄 색
    background_color: "#f3f7ea",
    theme_color: "#f3f7ea",
    // 크기별 아이콘. maskable은 운영체제가 원·둥근 네모로 잘라 써도 되는 아이콘입니다.
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
