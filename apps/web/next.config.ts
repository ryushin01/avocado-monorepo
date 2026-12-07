// 홍보 사이트 Next.js 설정입니다. 평소 빌드와 정적 데모 빌드가 같은 설정에서 출발합니다.
import { securityHeaders } from "@avocado/config/security-headers";
import { isStaticDemoBuild, staticDemoConfig } from "@avocado/config/static-demo/next-config.mjs";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { ANALYTICS_PATH, analyticsUpstream } from "./src/shared/config/analytics";

// 공통 보안 헤더(이미지는 같은 출처만). 방문 통계 중계 주소의 위쪽 서버 주소도 미리 구합니다.
const headers = securityHeaders();
const upstream = analyticsUpstream();

const nextConfig: NextConfig = {
  // next dev가 AGENTS.md에 영어 안내를 넣지 않게 끕니다(이 저장소는 손으로 관리).
  agentRules: false,
  // 응답 헤더에서 "X-Powered-By: Next.js"를 뺍니다.
  poweredByHeader: false,
  // React Compiler가 자동으로 메모이제이션합니다.
  reactCompiler: true,
  // 모든 경로에 보안 헤더를 붙입니다.
  headers: async () => [{ source: "/(.*)", headers }],
  // 방문 통계 중계 주소가 슬래시로 끝나도 되돌려 보내지 않습니다.
  skipTrailingSlashRedirect: true,
  // 방문 통계(PostHog) 요청을 같은 출처 경로로 중계해, 광고 차단기에 막히지 않게 하고 외부 주소를 CSP에 열지 않게 합니다.
  rewrites: async () => [
    { source: `${ANALYTICS_PATH}/static/:path*`, destination: `${upstream.assets}/static/:path*` },
    { source: `${ANALYTICS_PATH}/:path*`, destination: `${upstream.api}/:path*` },
  ],
  // 서버 컴포넌트 결과를 캐시하고, 화면의 정적인 부분을 미리 받아 둡니다(Partial Prefetching).
  cacheComponents: true,
  partialPrefetching: true,
  // 게임 표지 원본(BoardGameGeek 이미지 서버)만 최적화 대상으로 허용합니다.
  images: {
    remotePatterns: [new URL("https://cf.geekdo-images.com/**")],
  },
  // Tailwind CSS 4를 Turbopack 로더로 처리합니다.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// NEXT_PUBLIC_STATIC_DEMO=1로 빌드하면 정적 데모 설정으로 바꿉니다.
const staticDemo = isStaticDemoBuild();

// Sentry 빌드 설정으로 감쌉니다. 광고 차단기를 피하려고 오류를 /monitoring을 거쳐 보냅니다(정적 데모는 서버가 없어 끔).
export default withSentryConfig(staticDemo ? staticDemoConfig(nextConfig) : nextConfig, {
  tunnelRoute: staticDemo ? undefined : "/monitoring",
  silent: true,
  telemetry: false,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
