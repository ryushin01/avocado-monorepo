// 정적 데모 빌드(NEXT_PUBLIC_STATIC_DEMO=1)의 온라인 예약. 주소(?cafe=&date=&people=)마다 달라지는 화면이라 브라우저에서 그린다.
import { StaticDemoReservation } from "@/static-demo/static-demo-reservation";

export { metadata } from "@/_pages/reservation";

export default function StaticDemoReservationPage() {
  return <StaticDemoReservation />;
}
