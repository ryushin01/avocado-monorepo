// 정적 데모 빌드(NEXT_PUBLIC_STATIC_DEMO=1, Cloudflare Pages 공개 데모)의 Next.js 설정. 세 앱이 함께 쓴다.
// 서버 없이 브라우저만으로 돈다.
// - 라우트는 src/app의 *.demo.tsx·*.demo.ts만 쓴다. 메타데이터 파일(robots·sitemap·manifest)은 .demo 이름을 알아보지 못해
//   같은 주소의 라우트 핸들러(robots.txt/route.demo.ts 등)로 평소 함수의 결과를 내보낸다.
// - 화면·서버 액션·서버 코드는 그대로 브라우저 번들에 넣고(strip-server-directives.cjs가 "use server"·server-only를 지움),
//   서버에만 있는 연결(next/cache·next/server·next/headers, 앱별로 DB·로그인)만 브라우저용 모듈로 바꿔 끼운다.
// - 서버 컴포넌트는 브라우저에서 @avocado/ui/static-demo/router가 미리 풀어 그린다.
// - 보안 헤더는 빌드 뒤 write-static-headers가 out/_headers로 쓴다(값은 운영과 같은 securityHeaders()).
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/** 정적 데모 빌드인지 */
export const isStaticDemoBuild = () => process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/**
 * @param {import("next").NextConfig} config 평소 설정
 * @param {{ resolveAlias?: Record<string, string | { browser: string }> }} [options] 앱별로 브라우저 번들에서 바꿀 모듈
 * @returns {import("next").NextConfig}
 */
export function staticDemoConfig(config, { resolveAlias = {} } = {}) {
  return {
    ...config,
    output: "export",
    pageExtensions: ["demo.tsx", "demo.ts"],
    // 브라우저에서 서버 컴포넌트를 미리 풀 때 훅이 없는 컴포넌트를 직접 부르므로 컴파일러의 메모 캐시를 넣지 않는다.
    reactCompiler: false,
    cacheComponents: false,
    partialPrefetching: false,
    headers: undefined,
    rewrites: undefined,
    serverExternalPackages: [],
    images: { ...config.images, unoptimized: true },
    experimental: { ...config.experimental, useOffline: false },
    // 라우트가 달라 생성되는 라우트 타입이 평소와 다르다. 타입은 평소 빌드·pnpm typecheck가 본다.
    typescript: { ...config.typescript, ignoreBuildErrors: true },
    turbopack: {
      ...config.turbopack,
      rules: {
        ...config.turbopack?.rules,
        "*.sql": { type: "raw" },
        "*.{ts,tsx}": {
          condition: {
            all: [
              { not: "foreign" },
              { content: /["']use server["']|["']server-only["']|["']next\/(cache|server|headers)["']/ },
            ],
          },
          loaders: [require.resolve("./strip-server-directives.cjs")],
        },
      },
      resolveAlias: {
        ...config.turbopack?.resolveAlias,
        // 브라우저 번들에서만 바꾼다(미리 그리기는 빈 자리만 그리므로 서버 쪽은 원래 모듈을 둔다).
        "server-only": { browser: "@avocado/ui/static-demo/empty" },
        "node:crypto": { browser: "@avocado/ui/static-demo/node-crypto" },
        "static-demo/next-server": "@avocado/ui/static-demo/next-server",
        "static-demo/next-cache": "@avocado/ui/static-demo/next-cache",
        "static-demo/next-headers": "@avocado/ui/static-demo/next-headers",
        ...resolveAlias,
      },
    },
  };
}
