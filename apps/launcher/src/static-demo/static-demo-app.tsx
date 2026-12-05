"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { GamesPage } from "@/_pages/games";
import { HomePage } from "@/_pages/home";
import { NotFoundPage } from "@/_pages/not-found";
import { ReservationPage, metadata as reservationMetadata } from "@/_pages/reservation";
import { WaitlistPage, metadata as waitlistMetadata } from "@/_pages/waitlist";

type Page = (props: { searchParams: Promise<Record<string, string>>; params: Promise<object> }) => ReactNode;

const DEFAULT_TITLE = "보드게임 카페 키오스크";
const titleOf = (title: unknown) => (typeof title === "string" ? title : DEFAULT_TITLE);

const PAGES: Record<string, { page: Page; title: string }> = {
  "/": { page: HomePage, title: DEFAULT_TITLE },
  "/games": { page: GamesPage, title: DEFAULT_TITLE },
  "/reservation": { page: ReservationPage, title: titleOf(reservationMetadata.title) },
  "/waitlist": { page: WaitlistPage, title: titleOf(waitlistMetadata.title) },
};

/** 주소 → 평소 라우트(src/app)와 같은 화면. 데모 안내는 template.demo.tsx가 붙인다. */
const route: StaticDemoRoute = (path, query) => {
  const found = PAGES[path];
  if (!found) return { element: <NotFoundPage />, title: DEFAULT_TITLE };
  return {
    element: <found.page searchParams={Promise.resolve(query)} params={Promise.resolve({})} />,
    title: found.title,
  };
};

/** 정적 데모(서버 없음)의 모든 화면을 브라우저에서 그린다. 백오피스 대신 shared/api/static-demo-backoffice.ts가 응답한다. */
export function StaticDemoApp() {
  return <StaticDemoRouter route={route} fallbacks={{ notFound: <NotFoundPage /> }} />;
}
