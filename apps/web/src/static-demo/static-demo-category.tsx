// 정적 데모 라우터는 브라우저에서 화면을 고르므로 클라이언트 컴포넌트입니다.
"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { CategoryPage } from "@/_pages/category";

// 유형 목록의 정적 데모 입구. 라우터가 준비되는 동안 서버가 만든 화면(fallback)을 그대로 보여 줍니다.
export function StaticDemoCategory({ category, fallback }: { category: string; fallback: ReactNode }) {
  // 주소 쿼리(정렬 등)를 Promise로 감싸 화면에 넘깁니다.
  const route: StaticDemoRoute = (_path, query) => (
    <CategoryPage params={Promise.resolve({ category })} searchParams={Promise.resolve(query)} />
  );
  return <StaticDemoRouter route={route} fallbacks={{ loading: fallback }} />;
}
