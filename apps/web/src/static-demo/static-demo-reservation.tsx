// 정적 데모 라우터는 브라우저에서 화면을 고르므로 클라이언트 컴포넌트입니다.
"use client";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { ReservationPage } from "@/_pages/reservation";

// 주소 쿼리를 Promise로 감싸 평소 Next.js가 주던 모양으로 예약 화면에 넘깁니다.
const route: StaticDemoRoute = (_path, query) => (
  <ReservationPage searchParams={Promise.resolve(query)} params={Promise.resolve({})} />
);

// 정적 데모의 예약 화면 입구
export function StaticDemoReservation() {
  return <StaticDemoRouter route={route} />;
}
