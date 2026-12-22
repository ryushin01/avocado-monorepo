/**
 * 알고 있고 고치지 않기로 한 접근성 위반 목록(KNOWN_A11Y_ISSUES)과, axe 결과에서 그 항목만 빼는 도우미.
 * 앱 E2E(apps/admin/e2e/checks.ts 등)와 Storybook 검사(packages/ui/scripts/check-stories-a11y.mjs)가 함께 쓴다.
 *
 * 범위는 "규칙 + 글자색 + 바탕색" 조합으로 좁힌다. color-contrast 규칙 자체는 켜 둔 채, 아래 색 조합으로 그린
 * 글자만 통과시키므로 다른 색의 글자 대비 위반은 그대로 실패한다. 새 항목은 사용자 결정이 있을 때만 더한다.
 */

/** @type {readonly { rule: "color-contrast"; fgColor: string; bgColor: string; where: string; reason: string; decided: string }[]} */
export const KNOWN_A11Y_ISSUES = [
  // 2026-12-23 유신 결정: 키오스크·백오피스 개편 화면의 회색 글자는 레퍼런스 색 그대로 두고 공식 예외로 한다.
  // 백오피스 회색 글자(--quiet #656561, 흰 바탕 5.9:1)는 4.5:1을 넘어 항목이 필요 없고, 키오스크 회색만 남는다.
  // 점검 때 이 항목은 고치지도 묻지도 않는다(AGENTS.md, docs/DESIGN_SYSTEM.md).
  {
    rule: "color-contrast",
    fgColor: "#6b6b6c",
    bgColor: "#161616",
    where: "키오스크 회색 글자(--muted-foreground·--input, .kiosk-theme)",
    reason: "레퍼런스(scalzodesign.be) 색 그대로, 약 3.4:1",
    decided: "2026-12-23",
  },
];

/**
 * axe 위반 목록에서 KNOWN_A11Y_ISSUES에 맞는 요소만 뺀다. 요소가 모두 빠진 위반은 목록에서 없앤다.
 * axe의 color-contrast 결과는 요소마다 `any[].data`에 실제로 계산한 글자색(fgColor)·바탕색(bgColor)을 담는다.
 * @template {{ id: string; nodes: { any?: { data?: unknown }[] }[] }} V
 * @param {V[]} violations
 * @returns {V[]}
 */
export function withoutKnownA11yIssues(violations) {
  return violations
    .map((violation) => ({
      ...violation,
      nodes: violation.nodes.filter((node) => !isKnown(violation.id, node)),
    }))
    .filter((violation) => violation.nodes.length > 0);
}

/** @param {string} rule @param {{ any?: { data?: unknown }[] }} node */
function isKnown(rule, node) {
  return (node.any ?? []).some(({ data }) => {
    if (typeof data !== "object" || data === null) return false;
    const fg = "fgColor" in data && typeof data.fgColor === "string" ? data.fgColor.toLowerCase() : "";
    const bg = "bgColor" in data && typeof data.bgColor === "string" ? data.bgColor.toLowerCase() : "";
    return KNOWN_A11Y_ISSUES.some((issue) => issue.rule === rule && issue.fgColor === fg && issue.bgColor === bg);
  });
}
