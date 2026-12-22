// a11y-known-issues.mjs의 타입 선언(E2E의 TypeScript에서 가져오기 위함).
export declare const KNOWN_A11Y_ISSUES: readonly {
  rule: "color-contrast";
  fgColor: string;
  bgColor: string;
  where: string;
  reason: string;
  decided: string;
}[];
export declare function withoutKnownA11yIssues<V extends { id: string; nodes: { any?: { data?: unknown }[] }[] }>(
  violations: V[],
): V[];
