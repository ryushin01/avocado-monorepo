import { securityHeaders } from "@avocado/config/security-headers";
import { isStaticDemoBuild, staticDemoConfig } from "@avocado/config/static-demo/next-config.mjs";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { ANALYTICS_PATH, analyticsUpstream } from "./src/shared/config/analytics";

// 게임 표지는 Next.js 이미지 최적화를 거쳐 같은 주소에서 나간다.
const headers = securityHeaders();
const upstream = analyticsUpstream();

const nextConfig: NextConfig = {
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  poweredByHeader: false,
  reactCompiler: true,
  headers: async () => [{ source: "/(.*)", headers }],
  // 방문 통계도 같은 주소로 받아 PostHog로 넘긴다. PostHog API는 끝에 /가 붙은 경로를 쓰므로 리디렉트하지 않는다.
  skipTrailingSlashRedirect: true,
  rewrites: async () => [
    { source: `${ANALYTICS_PATH}/static/:path*`, destination: `${upstream.assets}/static/:path*` },
    { source: `${ANALYTICS_PATH}/:path*`, destination: `${upstream.api}/:path*` },
  ],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // 게임 표지는 avocado 데이터의 BoardGameGeek 원본을 Next.js가 크기에 맞게 줄여서 보낸다.
    remotePatterns: [new URL("https://cf.geekdo-images.com/**")],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// 정적 데모 빌드(Cloudflare Pages 공개 데모): 온라인 예약은 백오피스 대신 브라우저 안 가짜 백오피스가 응답한다.
const staticDemo = isStaticDemoBuild();

export default withSentryConfig(staticDemo ? staticDemoConfig(nextConfig) : nextConfig, {
  // 방문자 브라우저는 같은 주소로만 보낸다. CSP의 connect-src 'self'를 넓히지 않아도 되고 광고 차단기에도 덜 막힌다.
  // 정적 데모는 서버가 없어 터널을 두지 않는다.
  tunnelRoute: staticDemo ? undefined : "/monitoring",
  silent: true,
  telemetry: false,
  // 소스맵 올리기는 SENTRY_AUTH_TOKEN이 있을 때만 동작한다.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
