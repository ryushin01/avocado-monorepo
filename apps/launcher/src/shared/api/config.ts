// 이 파일은 서버에서만 읽어야 합니다(키오스크 토큰). 클라이언트 번들로 가져오면 빌드가 실패합니다.
import "server-only";

// 운영 빌드인지. 개발 중에는 로컬 백오피스와 강남점으로 바로 띄울 수 있게 기본값을 줍니다.
const production = process.env.NODE_ENV === "production";

// 키오스크 설정: 백오피스 주소, 이 기기가 놓인 매장, 기기 토큰(백오피스 매장 화면에서 발급)
export const LAUNCHER_CONFIG = {
  backofficeUrl: process.env.BACKOFFICE_URL || (production ? "" : "http://localhost:3000"),
  cafeId: process.env.LAUNCHER_CAFE_ID || (production ? "" : "c_gangnam"),
  apiToken: process.env.KIOSK_API_TOKEN ?? "",
};

// 운영에서 빠진 환경 변수 이름 목록. 비어 있지 않으면 화면에 설정 오류를 보여 줍니다.
export function missingLauncherConfig(): string[] {
  if (!production) return [];
  const { backofficeUrl, cafeId, apiToken } = LAUNCHER_CONFIG;
  return [
    ["BACKOFFICE_URL", backofficeUrl],
    ["LAUNCHER_CAFE_ID", cafeId],
    // 값이 빈 항목의 이름만 남깁니다.
    ["KIOSK_API_TOKEN", apiToken],
  ].flatMap(([name, value]) => (value ? [] : [name]));
}
