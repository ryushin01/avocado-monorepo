// 정적 데모에서는 sitemap.ts 규칙이 동작하지 않으므로, 같은 내용을 정적 파일로 내보냅니다.
import { resolveRouteData } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";

import { sitemap } from "@/_app";

// 빌드할 때 한 번 만들어 파일로 씁니다.
export const dynamic = "force-static";

export function GET() {
  return new Response(resolveRouteData(sitemap(), "sitemap"), { headers: { "content-type": "application/xml" } });
}
