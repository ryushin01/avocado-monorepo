// 사이트맵(/sitemap.xml): 검색 엔진에 알릴 모든 주소 목록입니다. 유형·게임이 늘어도 카탈로그에서 자동으로 만들어집니다.
import type { MetadataRoute } from "next";

import { CATALOG_GAMES, CATEGORY_INFO } from "@avocado/domain/catalog";

import { siteUrl } from "@/shared/config";

export function sitemap(): MetadataRoute.Sitemap {
  // 홈, 소개, 예약, 유형 페이지, 게임 상세 페이지 순서입니다.
  const paths = [
    "",
    "/about",
    "/reservation",
    ...CATEGORY_INFO.map((c) => `/games/${c.key}`),
    ...CATALOG_GAMES.map((g) => `/game/${g.bggId}`),
  ];
  // 사이트 주소를 앞에 붙여 절대 주소로 만듭니다.
  return paths.map((path) => ({ url: `${siteUrl()}${path}` }));
}
