// 백오피스 Next.js 설정입니다. 평소 빌드와 정적 데모 빌드가 같은 설정에서 출발합니다.
import { securityHeaders } from "@avocado/config/security-headers";
import { isStaticDemoBuild, staticDemoConfig } from "@avocado/config/static-demo/next-config.mjs";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// 공통 보안 헤더. 관리자가 원본 이미지 주소(http·https)를 직접 입력할 수 있어 이미지는 두 방식 모두 허용합니다.
const headers = securityHeaders({ imgSrc: ["http:", "https:"] });

const nextConfig: NextConfig = {
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  poweredByHeader: false,
  reactCompiler: true,
  headers: async () => [{ source: "/(.*)", headers }],
  cacheComponents: true,
  // PGlite는 자기 WASM·데이터 파일을 패키지 폴더에서 읽으므로 번들하지 않고 Node가 직접 불러오게 합니다.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: true,
  experimental: {
    authInterrupts: true,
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

// 정적 데모 빌드(Cloudflare Pages 공개 데모): DB는 브라우저 PGlite(IndexedDB), 로그인은 브라우저 저장소(src/static-demo)입니다.
const staticDemo = isStaticDemoBuild();
// 서버 전용 모듈을 브라우저용 대체 파일로 바꿔 끼웁니다.
const shim = (name: string) => ({ browser: `./src/static-demo/shims/${name}.ts` });

// Sentry 빌드 설정으로 감쌉니다.
export default withSentryConfig(
  staticDemo
    ? staticDemoConfig(nextConfig, {
        resolveAlias: {
          "next-auth": shim("next-auth"),
          "next-auth/react": shim("next-auth-react"),
          "next-auth/providers/credentials": shim("next-auth-credentials"),
          "@/db/server": { browser: "./src/static-demo/db.ts" },
        },
      })
    : nextConfig,
  {
    // 브라우저는 같은 주소(/monitoring)로만 보냅니다. CSP의 connect-src 'self'를 넓히지 않아도 됩니다.
    // 정적 데모는 서버가 없어 터널을 두지 않습니다.
    tunnelRoute: staticDemo ? undefined : "/monitoring",
    silent: true,
    telemetry: false,
    // 소스맵 올리기는 SENTRY_AUTH_TOKEN이 있을 때만 동작합니다.
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
  },
);
