// 정적 데모 라우터는 브라우저에서 화면을 고르므로 클라이언트 컴포넌트입니다.
"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { GamesPage } from "@/_pages/games";
import { HomePage } from "@/_pages/home";
import { NotFoundPage } from "@/_pages/not-found";
import { ReservationPage } from "@/_pages/reservation";
import { WaitlistPage } from "@/_pages/waitlist";

// 화면 컴포넌트의 모양: Next.js 페이지처럼 searchParams·params를 Promise로 받습니다.
type Page = (props: { searchParams: Promise<Record<string, string>>; params: Promise<object> }) => ReactNode;

// 주소 → 화면 표
const PAGES: Record<string, Page> = {
  "/": HomePage,
  "/games": GamesPage,
  "/reservation": ReservationPage,
  "/waitlist": WaitlistPage,
};

// 주소를 받아 그릴 요소를 돌려줍니다. 표에 없으면 없는 화면 안내를 그립니다.
const route: StaticDemoRoute = (path, query) => {
  const Page = PAGES[path];
  if (!Page) return <NotFoundPage />;
  // 평소 Next.js가 주던 것처럼 쿼리를 Promise로 감싸 넘깁니다.
  return <Page searchParams={Promise.resolve(query)} params={Promise.resolve({})} />;
};

// 정적 데모 앱의 입구
export function StaticDemoApp() {
  return <StaticDemoRouter route={route} fallbacks={{ notFound: <NotFoundPage /> }} />;
}
