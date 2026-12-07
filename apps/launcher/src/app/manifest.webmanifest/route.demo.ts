// 정적 데모에서는 manifest.ts 규칙이 동작하지 않으므로, 같은 내용을 정적 파일로 내보내는 라우트를 직접 둡니다.
import { resolveRouteData } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";

import { manifest } from "@/_app";

// 빌드할 때 한 번 만들어 파일로 씁니다.
export const dynamic = "force-static";

// Next.js가 manifest()를 JSON으로 바꾸는 내부 함수를 그대로 써서 평소 빌드와 같은 결과를 냅니다.
export function GET() {
  return new Response(resolveRouteData(manifest(), "manifest"), {
    headers: { "content-type": "application/manifest+json" },
  });
}
