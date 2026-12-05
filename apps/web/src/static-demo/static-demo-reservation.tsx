"use client";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { ReservationPage } from "@/_pages/reservation";

/** 평소 라우트(src/app/reservation)와 같은 화면. 예약 API는 shared/api/static-demo-booking.ts가 대신 응답한다. */
const route: StaticDemoRoute = (_path, query) => ({
  element: <ReservationPage searchParams={Promise.resolve(query)} params={Promise.resolve({})} />,
});

export function StaticDemoReservation() {
  return <StaticDemoRouter route={route} />;
}
