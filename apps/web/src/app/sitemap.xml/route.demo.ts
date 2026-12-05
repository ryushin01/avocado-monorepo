// 정적 데모 빌드의 /sitemap.xml. 메타데이터 파일(sitemap.ts)은 .demo 이름을 쓸 수 없어 같은 함수의 결과를 내보낸다.
import { resolveRouteData } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";

import { sitemap } from "@/_app";

export const dynamic = "force-static";

export function GET() {
  return new Response(resolveRouteData(sitemap(), "sitemap"), { headers: { "content-type": "application/xml" } });
}
