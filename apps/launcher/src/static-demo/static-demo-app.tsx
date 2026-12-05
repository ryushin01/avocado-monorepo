"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { GamesPage } from "@/_pages/games";
import { HomePage } from "@/_pages/home";
import { NotFoundPage } from "@/_pages/not-found";
import { ReservationPage } from "@/_pages/reservation";
import { WaitlistPage } from "@/_pages/waitlist";

type Page = (props: { searchParams: Promise<Record<string, string>>; params: Promise<object> }) => ReactNode;

const PAGES: Record<string, Page> = {
  "/": HomePage,
  "/games": GamesPage,
  "/reservation": ReservationPage,
  "/waitlist": WaitlistPage,
};

/** 주소 → 평소 라우트(src/app)와 같은 화면. 데모 안내는 template.demo.tsx가 붙인다. */
const route: StaticDemoRoute = (path, query) => {
  const Page = PAGES[path];
  if (!Page) return <NotFoundPage />;
  return <Page searchParams={Promise.resolve(query)} params={Promise.resolve({})} />;
};

/** 정적 데모(서버 없음)의 모든 화면을 브라우저에서 그린다. 백오피스 대신 shared/api/static-demo-backoffice.ts가 응답한다. */
export function StaticDemoApp() {
  return <StaticDemoRouter route={route} fallbacks={{ notFound: <NotFoundPage /> }} />;
}
