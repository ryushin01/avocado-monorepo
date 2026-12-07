// 키오스크(런처) 앱의 Next.js 설정입니다. 평소 빌드와 정적 데모 빌드가 같은 설정에서 출발합니다.
import { securityHeaders } from "@avocado/config/security-headers";
import { isStaticDemoBuild, staticDemoConfig } from "@avocado/config/static-demo/next-config.mjs";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// 공통 보안 헤더. 게임 표지는 백오피스 관리자가 넣은 외부 주소라 http·https 이미지를 허용합니다.
const headers = securityHeaders({ imgSrc: ["http:", "https:"] });

const nextConfig: NextConfig = {
  // next dev가 AGENTS.md에 영어 안내를 넣지 않게 끕니다(이 저장소는 손으로 관리).
  agentRules: false,
  // 응답 헤더에서 "X-Powered-By: Next.js"를 뺍니다.
  poweredByHeader: false,
  // React Compiler가 자동으로 메모이제이션합니다(성능만을 위한 useMemo·useCallback이 필요 없음).
  reactCompiler: true,
  // 모든 경로에 보안 헤더를 붙이고, 서비스 워커 파일은 늘 새로 받게 캐시를 끕니다(옛 워커가 남지 않게).
  headers: async () => [
    { source: "/(.*)", headers },
    {
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      ],
    },
  ],
  // 서버 컴포넌트 결과를 캐시해 쓰고, 화면의 정적인 부분을 미리 받아 둡니다(Partial Prefetching).
  cacheComponents: true,
  partialPrefetching: true,
  // next/offline의 useOffline(인터넷 끊김 감지)을 켭니다.
  experimental: {
    useOffline: true,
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
