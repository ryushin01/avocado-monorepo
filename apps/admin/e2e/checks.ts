import AxeBuilder from "@axe-core/playwright";
import { withoutKnownA11yIssues } from "@avocado/config/a11y-known-issues";
import { expect, type BrowserContext, type Page } from "@playwright/test";

/**
 * localhost 밖으로 나가는 브라우저 요청을 모두 끊는다(인터넷이 없는 장비). 끊긴 주소를 모아 돌려주므로,
 * 테스트 끝에 빈 배열인지 보면 글꼴·스크립트·이미지가 모두 같은 주소에서 나왔는지 알 수 있다.
 * 게임 표지 원본(BoardGameGeek)은 서버의 이미지 최적화가 받으므로, 최적화 경로 중 외부 원본을 가리키는 요청도 실패시켜
 * 원본 서버 장애를 흉내 낸다(함께 배포한 로컬 썸네일은 그대로).
 */
export async function blockExternal(context: BrowserContext) {
  const blocked: string[] = [];
  await context.route(
    (url) => url.hostname !== "localhost" && url.hostname !== "127.0.0.1",
    (route) => {
      blocked.push(route.request().url());
      return route.abort("internetdisconnected");
    },
  );
  await context.route(/\/_next\/image\?url=https?%3A%2F%2F/, (route) => route.abort("internetdisconnected"));
  return blocked;
}

/**
 * axe로 WCAG 2.2 A·AA와 권장 규칙을 검사한다. 실패하면 규칙 id와 걸린 요소를 보여 준다.
 * 글자 대비(color-contrast)는 모든 화면에서 검사하고, 사용자 결정으로 예외로 둔 색 조합(KNOWN_A11Y_ISSUES,
 * `@avocado/config/a11y-known-issues`)만 뺀다. 그 밖의 대비 위반은 그대로 실패한다.
 * `include`·`disableRules`: 화면 일부(열린 팝업 등)만 볼 때 쓴다. 뺀 규칙은 부르는 쪽에 이유를 적는다.
 */
export async function expectNoViolations(
  page: Page,
  { include, disableRules = [] }: { include?: string; disableRules?: string[] } = {},
) {
  const axe = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
    "wcag22aa",
    "best-practice",
  ]);
  if (include) axe.include(include);
  // 메뉴·화면이 투명도 전환으로 나타나는 도중에 재면 글자가 옅은 중간 색으로 계산된다. 대비 검사를 켜 두었으므로
  // 진행 중인 애니메이션이 끝나기를(최대 3초) 기다린 모습을 검사한다(무한 반복 애니메이션은 기다리지 않음).
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
          .map((animation) => animation.finished.catch(() => undefined)),
      ),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]),
  );
  if (disableRules.length > 0) axe.disableRules(disableRules);
  const violations = withoutKnownA11yIssues((await axe.analyze()).violations);
  expect(violations.map(describeViolation)).toEqual([]);
}

/** 실패 메시지: 규칙·심각도와 걸린 요소. 대비 위반은 axe가 계산한 글자색·바탕색·대비도 함께 보여 준다. */
export function describeViolation(v: {
  id: string;
  impact?: string | null;
  nodes: { html: string; any?: { data?: unknown }[] }[];
}) {
  return {
    rule: v.id,
    impact: v.impact,
    targets: v.nodes.map((n) => {
      const data = n.any?.[0]?.data;
      const colors =
        typeof data === "object" && data !== null && "fgColor" in data && "bgColor" in data
          ? ` [${String(data.fgColor)} / ${String(data.bgColor)}${"contrastRatio" in data ? ` ${String(data.contrastRatio)}:1` : ""}]`
          : "";
      return n.html.slice(0, 160) + colors;
    }),
  };
}
