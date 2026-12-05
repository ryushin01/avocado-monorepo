/**
 * 정적 데모(Cloudflare Pages): 서버 없이 정적 파일만으로 배포한다. 온라인 예약은 백오피스 대신 브라우저 안 가짜 백오피스
 * (shared/api/static-demo-booking.ts)가 응답한다(build:static).
 */
export function isStaticDemo(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
}
