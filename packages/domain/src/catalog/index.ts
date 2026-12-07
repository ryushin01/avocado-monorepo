// 보드게임 카탈로그 데이터의 입구입니다. 홍보 사이트와 백오피스 시드가 이 파일로 게임 목록을 읽습니다.
// JSON은 빌드할 때 번들에 들어가므로 서버 없이도(정적 페이지) 읽을 수 있습니다.
import data from "../../data/catalog.json";
import type { CatalogData, CatalogGame, GameCategory } from "./types";

// 게임 유형·타입 정의도 함께 내보내, 쓰는 쪽은 이 경로 하나만 가져오면 됩니다.
export * from "./types";

// JSON을 가져오면 타입이 넓게 잡히므로, 저장소가 만든 파일 모양(CatalogData)으로 알려 줍니다.
const catalog = data as CatalogData;

// 전체 게임 목록. readonly로 내보내 쓰는 쪽에서 실수로 바꾸지 못하게 합니다.
export const CATALOG_GAMES: readonly CatalogGame[] = catalog.games;

// 유형(전략·가족 등)별 설명 목록
export const CATEGORY_INFO = catalog.categories;

// BoardGameGeek 번호로 게임 하나를 찾습니다. 없으면 undefined입니다.
export function findCatalogGame(bggId: number) {
  return CATALOG_GAMES.find((g) => g.bggId === bggId);
}

// 한 유형에 속한 게임만 골라냅니다. 게임은 유형을 여러 개 가질 수 있습니다.
export function catalogGamesIn(category: GameCategory) {
  return CATALOG_GAMES.filter((g) => g.categories.includes(category));
}
