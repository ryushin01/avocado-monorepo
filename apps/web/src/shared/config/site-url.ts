// 사이트의 절대 주소(사이트맵·공유 미리보기에 필요). 환경 변수 SITE_URL → Vercel 주소 → 로컬 순서로 고릅니다.
export function siteUrl() {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3002");
  // 끝의 /를 떼서 `${주소}/경로`로 이을 때 //가 생기지 않게 합니다.
  return url.replace(/\/+$/, "");
}
