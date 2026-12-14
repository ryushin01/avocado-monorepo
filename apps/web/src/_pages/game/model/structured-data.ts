// 검색 엔진이 읽는 구조화 데이터(JSON-LD, schema.org)를 만듭니다. 화면에는 보이지 않습니다.
import { GAME_CATEGORY_LABELS, type CatalogGame, type CategoryInfo } from "@avocado/domain/catalog";

import { BRAND } from "@/shared/config";

// 게임 상세 화면의 구조화 데이터: 게임 정보(Game)와 화면의 이동 경로(홈 > 대표 유형 > 게임)입니다.
export function gameStructuredData(game: CatalogGame, mainCategory: Pick<CategoryInfo, "key" | "label">, site: string) {
  const url = `${site}/game/${game.bggId}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Game",
        "@id": url,
        url,
        name: game.name,
        alternateName: game.englishName,
        image: game.imageUrl,
        author: game.designers.map((name) => ({ "@type": "Person", name })),
        datePublished: String(game.yearReleased),
        genre: game.categories.map((c) => GAME_CATEGORY_LABELS[c]),
        keywords: game.tags.join(", "),
        numberOfPlayers: { "@type": "QuantitativeValue", minValue: game.minPlayers, maxValue: game.maxPlayers },
        // "10-"은 schema.org의 열린 나이 범위 표기(10세 이상)입니다.
        typicalAgeRange: `${game.minAge}-`,
        // ISO 8601 기간(분). 가장 오래 걸리는 시간을 적습니다.
        timeRequired: `PT${game.playTimeMax}M`,
        inLanguage: game.koreanEdition ? "ko" : undefined,
        isPartOf: { "@type": "WebSite", name: BRAND.name, url: `${site}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: mainCategory.label, item: `${site}/games/${mainCategory.key}` },
          { "@type": "ListItem", position: 3, name: game.name, item: url },
        ],
      },
    ],
  };
}

// <script type="application/ld+json">에 넣을 문자열. 글 속의 "</script>"가 스크립트를 끝내지 못하게 <를 이스케이프합니다.
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
