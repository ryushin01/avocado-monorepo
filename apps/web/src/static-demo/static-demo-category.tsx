"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { CategoryPage } from "@/_pages/category";

/** 평소 라우트(src/app/games/[category])와 같은 화면을 주소의 정렬에 맞춰 브라우저에서 그린다. */
export function StaticDemoCategory({ category, fallback }: { category: string; fallback: ReactNode }) {
  const route: StaticDemoRoute = (_path, query) => ({
    element: <CategoryPage params={Promise.resolve({ category })} searchParams={Promise.resolve(query)} />,
  });
  return <StaticDemoRouter route={route} fallbacks={{ loading: fallback }} />;
}
