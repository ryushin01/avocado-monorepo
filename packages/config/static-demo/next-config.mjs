// 공개 정적 데모 빌드(`build:static`)에서 쓰는 Next.js 설정 바꾸기 도우미입니다.
// 서버 없이 HTML·JS 파일만 만들도록(output: "export") 평소 설정을 덮어씁니다.
import { createRequire } from "node:module";

// 로더 파일의 절대 경로를 찾으려고 이 파일 기준의 require를 만듭니다.
const require = createRequire(import.meta.url);

// 정적 데모 빌드인지 환경 변수로 판단합니다. next.config.ts가 이 값으로 평소 설정과 데모 설정을 고릅니다.
export const isStaticDemoBuild = () => process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/**
 * @param {import("next").NextConfig} config 평소 설정
 * @param {{ resolveAlias?: Record<string, string | { browser: string }> }} [options] 앱별로 브라우저 번들에서 바꿀 모듈
 * @returns {import("next").NextConfig}
 */
export function staticDemoConfig(config, { resolveAlias = {} } = {}) {
  // 평소 설정을 펼친 뒤 정적 데모에 필요한 것만 덮어씁니다.
  return {
    ...config,
    // next build가 서버 없이 out/ 폴더에 정적 파일만 씁니다.
    output: "export",
    // 라우트 파일 중 *.demo.tsx만 페이지로 읽습니다(서버용 page.tsx와 나란히 둠).
    pageExtensions: ["demo.tsx", "demo.ts"],
    // 데모 번들은 화면을 한 번 그리고 끝나는 단순한 구조라 컴파일러와 캐시 기능을 끕니다.
    reactCompiler: false,
    cacheComponents: false,
    // 정적 파일에는 서버가 없어 미리 받기(Partial Prefetching)·헤더·주소 바꾸기를 쓸 수 없습니다. 헤더는 _headers 파일로 따로 씁니다.
    partialPrefetching: false,
    headers: undefined,
    rewrites: undefined,
    // 서버에서만 쓰던 외부 패키지 목록을 비웁니다. 데모에서는 모두 브라우저 번들에 들어갑니다.
    serverExternalPackages: [],
    // 이미지 최적화 서버가 없으므로 원본 그대로 씁니다.
    images: { ...config.images, unoptimized: true },
    // 오프라인 기능 실험 옵션은 정적 데모에서 끕니다.
    experimental: { ...config.experimental, useOffline: false },
    // 서버 전용 코드를 브라우저용으로 바꿔 끼운 탓에 생기는 타입 차이는 평소 빌드의 타입 검사가 이미 봤으므로 넘어갑니다.
    typescript: { ...config.typescript, ignoreBuildErrors: true },
    // Turbopack(번들러) 설정: 파일 종류별 로더와 모듈 바꿔 끼우기입니다.
    turbopack: {
      ...config.turbopack,
      rules: {
        ...config.turbopack?.rules,
        // 마이그레이션 .sql 파일은 글자 그대로 가져와 브라우저 PGlite에서 실행합니다.
        "*.sql": { type: "raw" },
        // "use server"·server-only·next/cache 등을 쓰는 파일에서 서버 지시문을 걷어 내 브라우저 번들에 넣을 수 있게 합니다.
        "*.{ts,tsx}": {
          condition: {
            all: [
              // node_modules 안의 파일(foreign)은 건드리지 않습니다.
              { not: "foreign" },
              { content: /["']use server["']|["']server-only["']|["']next\/(cache|server|headers)["']/ },
            ],
          },
          loaders: [require.resolve("./strip-server-directives.cjs")],
        },
      },
      // 서버 전용 모듈을 브라우저에서 돌아가는 대체 모듈로 바꿔 끼웁니다.
      resolveAlias: {
        ...config.turbopack?.resolveAlias,
        // server-only는 빈 모듈로 바꿔, 서버 코드가 브라우저에서 불려도 오류가 나지 않게 합니다.
        "server-only": { browser: "@avocado/ui/static-demo/empty" },
        // node:crypto는 브라우저의 Web Crypto로 흉내 낸 모듈로 바꿉니다.
        "node:crypto": { browser: "@avocado/ui/static-demo/node-crypto" },
        // next/server·cache·headers를 브라우저용 흉내 모듈로 바꿉니다(앱의 next.config.ts가 이 별칭으로 연결).
        "static-demo/next-server": "@avocado/ui/static-demo/next-server",
        "static-demo/next-cache": "@avocado/ui/static-demo/next-cache",
        "static-demo/next-headers": "@avocado/ui/static-demo/next-headers",
        // 앱마다 더 바꿔 끼울 모듈(예: 백오피스의 DB 연결)을 받아 덧붙입니다.
        ...resolveAlias,
      },
    },
  };
}
