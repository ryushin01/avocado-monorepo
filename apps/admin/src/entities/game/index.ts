// 게임 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export type { GameInput } from "./model/schema";
export { compareCatalog, nextGameSort, type GameSortKey } from "./model/sort";
export {
  GAME_CATEGORIES,
  GAME_CATEGORY_LABELS,
  GAME_DIFFICULTIES,
  GAME_DIFFICULTY_LABELS,
  type BoardGame,
  type GameListFilter,
  type GameHolding,
  type CatalogEntry,
  type GameCategory,
  type GameDifficulty,
} from "./model/types";
export {
  formatPlayers,
  formatPlayTime,
  formatGameMeta,
  GameThumbnail,
  GameNameCell,
  GameCategoryBadges,
} from "./ui/game-display";
