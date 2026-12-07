import type { GameCategory, GameDifficulty } from "@avocado/domain/catalog";

import type { GameSortKey } from "./sort";

// 유형·난이도는 모든 앱이 함께 쓰는 공통 카탈로그 패키지에 있습니다.
export {
  GAME_CATEGORIES,
  GAME_CATEGORY_LABELS,
  GAME_DIFFICULTIES,
  GAME_DIFFICULTY_LABELS,
  type GameCategory,
  type GameDifficulty,
} from "@avocado/domain/catalog";

// 본사 공통 카탈로그의 보드게임. 매장별 보유 수량·상태는 inventory에서 관리합니다.
export type BoardGame = {
  id: string;
  // BoardGameGeek ID(외부 데이터에서 가져온 경우).
  bggId?: number;
  name: string;
  englishName?: string;
  // 원본 이미지 주소(관리자가 입력하거나 avocado 데이터에서 가져온 값).
  imageUrl?: string;
  // 목록용 작은 썸네일(public 아래 경로). scripts/import-avocado-images.mjs가 avocado 게임의 원본 이미지로 만듭니다.
  // 없으면 원본 이미지를 그대로 씁니다.
  thumbnailUrl?: string;
  categories: GameCategory[];
  minPlayers: number;
  maxPlayers: number;
  playTimeMin: number;
  playTimeMax: number;
  difficulty: GameDifficulty;
  createdAt: string;
  // 편집 폼의 낙관적 잠금용 행 버전. 바꿀 때마다 새 값을 받습니다(db/schema.ts의 version).
  version: number;
};

// 카탈로그 목록의 검색·정렬 조건(주소의 검색어에서 읽음).
export type GameListFilter = {
  q?: string;
  category?: GameCategory;
  sort?: GameSortKey;
  order?: "desc";
};

// 게임 하나를 가진 매장 수와 총 수량.
export type GameHolding = { cafeCount: number; quantity: number };

// 카탈로그 목록에서 함께 보여 주는 매장 보유 현황.
export type CatalogEntry = BoardGame & { holding: GameHolding };
