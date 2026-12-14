import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    // 정적 데모의 브라우저 DB는 마이그레이션 SQL을 문자열로 가져온다(next.config.ts의 "*.sql" 규칙과 같게).
    {
      name: "sql-as-text",
      transform: (code, id) => (id.endsWith(".sql") ? `export default ${JSON.stringify(code)};` : undefined),
    },
  ],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // 저장소 테스트는 테스트마다 새 PGlite에 마이그레이션을 적용해 CI처럼 느린 컴퓨터에서는 5초를 넘긴다.
    testTimeout: 30_000,
    // 테스트 DB(PGlite)는 beforeEach에서 만듭니다. 기기가 바쁠 때 훅의 기본 제한(10초)에 걸리지 않게 본문과 같은 제한을 줍니다.
    hookTimeout: 30_000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/app/**", "src/db/migrations/**", "src/**/index.ts", "src/**/@x/**"],
    },
  },
});
