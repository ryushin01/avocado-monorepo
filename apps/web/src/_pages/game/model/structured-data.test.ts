import { describe, expect, it } from "vitest";

import { CATALOG_GAMES, CATEGORY_INFO } from "@avocado/domain/catalog";

import { gameStructuredData, jsonLdText } from "./structured-data";

// 사이트 주소는 환경 변수에서 오므로 테스트에서는 고정 값을 넘깁니다.
const SITE = "https://example.test";
const game = CATALOG_GAMES[0];
// 화면과 같은 규칙: 게임의 첫 번째 유형이 대표 유형입니다.
const category = CATEGORY_INFO.find((c) => c.key === game.categories[0])!;

describe("게임 상세의 구조화 데이터", () => {
  it("게임 이름·디자이너·인원·시간을 schema.org Game으로 적는다", () => {
    const [info] = gameStructuredData(game, category, SITE)["@graph"];
    expect(info).toMatchObject({
      "@type": "Game",
      url: `${SITE}/game/${game.bggId}`,
      name: game.name,
      alternateName: game.englishName,
      datePublished: String(game.yearReleased),
      numberOfPlayers: { minValue: game.minPlayers, maxValue: game.maxPlayers },
      typicalAgeRange: `${game.minAge}-`,
      timeRequired: `PT${game.playTimeMax}M`,
    });
    expect(info).toHaveProperty(
      "author",
      game.designers.map((name) => ({ "@type": "Person", name })),
    );
  });

  it("이동 경로를 홈 > 대표 유형 > 게임 순서의 절대 주소로 적는다", () => {
    const [, breadcrumb] = gameStructuredData(game, category, SITE)["@graph"];
    expect(breadcrumb).toHaveProperty("itemListElement", [
      { "@type": "ListItem", position: 1, name: "홈", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: category.label, item: `${SITE}/games/${category.key}` },
      { "@type": "ListItem", position: 3, name: game.name, item: `${SITE}/game/${game.bggId}` },
    ]);
  });

  it("카탈로그의 모든 게임이 JSON으로 바뀌고 <를 남기지 않는다", () => {
    // 게임 이름·태그에 어떤 글자가 들어 있어도(따옴표, 꺾쇠 등) 스크립트가 깨지지 않는지 실제 데이터 전체로 봅니다.
    for (const item of CATALOG_GAMES) {
      const main = CATEGORY_INFO.find((c) => c.key === item.categories[0])!;
      const text = jsonLdText(gameStructuredData(item, main, SITE));
      expect(text).not.toContain("<");
      expect(JSON.parse(text)["@graph"]).toHaveLength(2);
    }
  });

  it("글 속의 </script>가 스크립트를 끝내지 못하게 한다", () => {
    expect(jsonLdText({ name: "</script>" })).toBe('{"name":"\\u003c/script>"}');
  });
});
