// 게임 정렬 규칙. 화면과 떨어진 순수 함수라 단위 테스트로 검사합니다.
import type { CatalogGame } from "@avocado/domain/catalog";

// 정렬 기준 목록과 화면에 보일 이름. Record로 두면 기준을 더할 때 이름을 빠뜨리면 타입 오류가 납니다.
export const GAME_SORTS = ["ranking", "recent", "rating", "weight"] as const;
export type GameSort = (typeof GAME_SORTS)[number];

export const GAME_SORT_LABELS: Record<GameSort, string> = {
  ranking: "랭킹순",
  recent: "최신순",
  rating: "평점순",
  weight: "난이도순",
};

// 주소 쿼리(?sort=)를 정렬 기준으로 바꿉니다. 목록에 없는 값은 "랭킹순"으로 둡니다(외부 입력 검증).
export function parseGameSort(value: string | string[] | undefined): GameSort {
  // 같은 쿼리가 여러 번 오면 첫 값만 씁니다.
  const v = Array.isArray(value) ? value[0] : value;
  return (GAME_SORTS as readonly string[]).includes(v ?? "") ? (v as GameSort) : "ranking";
}

// 원본 목록을 바꾸지 않게 복사해 정렬합니다. 값이 같으면 BoardGameGeek 순위로 가립니다.
export function sortGames(games: readonly CatalogGame[], sort: GameSort): CatalogGame[] {
  // 기준별 비교 값: 큰 쪽이 먼저 나와야 하는 기준(최신·평점·난이도)은 부호를 바꿔 작은 값이 앞에 오게 합니다.
  const key: Record<GameSort, (g: CatalogGame) => number> = {
    ranking: (g) => g.rank,
    recent: (g) => -g.yearReleased,
    rating: (g) => -g.rating,
    weight: (g) => -g.weight,
  };
  return [...games].sort((a, b) => key[sort](a) - key[sort](b) || a.rank - b.rank);
}
