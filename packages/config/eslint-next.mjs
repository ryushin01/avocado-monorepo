// 세 앱이 함께 쓰는 ESLint 기본 설정입니다(Next.js 권장 + 접근성 + Prettier와 겹치는 규칙 끄기).
import { globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

// eslint-config-next가 이미 등록한 jsx-a11y 플러그인을 꺼내 씁니다. 같은 플러그인을 다시 등록하면 중복 오류가 납니다.
const jsxA11y = nextVitals.find((config) => config.plugins?.["jsx-a11y"])?.plugins?.["jsx-a11y"];

// 앱의 eslint.config.mjs가 이 배열을 펼쳐 씁니다. 뒤에 오는 설정이 앞의 것을 덮어씁니다.
export const nextAppConfig = [
  // Core Web Vitals에 영향을 주는 Next.js 규칙과 TypeScript 규칙을 켭니다.
  ...nextVitals,
  ...nextTs,
  // eslint-config-next는 jsx-a11y 규칙을 몇 개만 켜므로, recommended 규칙을 모두 켭니다.
  {
    files: ["**/*.{jsx,tsx}"],
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // tabIndex는 원래 상호작용 요소에만 주지만, 탭 패널과 이름 있는 영역(가로 스크롤 표)에는 허용합니다.
      "jsx-a11y/no-noninteractive-tabindex": ["error", { tags: [], roles: ["tabpanel", "region"] }],
    },
  },
  // Prettier가 맡는 서식 규칙을 꺼서 두 도구가 부딪히지 않게 합니다(맨 뒤에 둬야 앞의 규칙을 끕니다).
  prettier,
  // 빌드 결과물과 자동 생성 파일은 검사하지 않습니다.
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
];
