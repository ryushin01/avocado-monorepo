// 정적 데모의 /reservation 라우트. 서버가 없으므로 브라우저 안 데모 라우터가 화면을 그립니다.
import { StaticDemoReservation } from "@/static-demo/static-demo-reservation";

// 페이지 제목은 평소 화면과 같게 둡니다.
export { metadata } from "@/_pages/reservation";

export default function StaticDemoReservationPage() {
  return <StaticDemoReservation />;
}
