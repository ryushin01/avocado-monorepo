// 게임 둘러보기의 거르기 규칙(주소 쿼리 ↔ 조건 객체, 목록 거르기·정렬)입니다. 화면과 떨어진 순수 함수라 단위 테스트로 검사합니다.
import { GAME_CATEGORIES, type GameCategory } from "@avocado/domain/catalog";
import type { KioskGame } from "@avocado/domain/kiosk";

// 거르기 조건: 인원, 유형, 지금 이용 가능한 것만
export type KioskFilter = {
  players?: number;
  category?: GameCategory;
  availableOnly?: boolean;
};

// 고를 수 있는 인원 칩. 8은 "8명 이상"입니다.
export const PLAYER_OPTIONS = [2, 3, 4, 5, 6, 8] as const;

// 같은 쿼리가 여러 번 오면(?a=1&a=2) 첫 값만 씁니다.
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// 주소 쿼리를 조건으로 바꿉니다. 손님이 주소를 직접 바꿔도 허용 목록에 없는 값은 버립니다(외부 입력 검증).
export function parseKioskFilter(params: Record<string, string | string[] | undefined>): KioskFilter {
  const players = Number(first(params.players));
  const category = first(params.category);
  return {
    // 목록에 있는 값만 받아들이고, 아니면 조건 없음(undefined)으로 둡니다.
    players: (PLAYER_OPTIONS as readonly number[]).includes(players) ? players : undefined,
    category: (GAME_CATEGORIES as readonly string[]).includes(category ?? "") ? (category as GameCategory) : undefined,
    availableOnly: first(params.available) === "1",
  };
}

// 조건에 맞는 게임만 남기고, 이용 가능 → 이용 중 → 쓸 수 없음 순서로 정렬합니다.
export function filterKioskGames(games: KioskGame[], filter: KioskFilter) {
  // 상태별 정렬 순위
  const rank = { available: 0, "in-use": 1, unavailable: 2 } as const;
  // 같은 순위끼리는 원래 순서(이름순)를 지키도록 원래 위치를 함께 들고 정렬합니다.
  return (
    games
      .filter((g) => {
        if (filter.players !== undefined) {
          // 8명 이상은 최대 인원이 8 이상인 게임, 그 밖에는 그 인원이 인원 범위 안에 드는 게임
          const fits =
            filter.players === 8 ? g.maxPlayers >= 8 : g.minPlayers <= filter.players && filter.players <= g.maxPlayers;
          if (!fits) return false;
        }
        if (filter.category && !g.categories.includes(filter.category)) return false;
        if (filter.availableOnly && g.availability !== "available") return false;
        return true;
      })
      // 같은 순위끼리 원래 순서를 지키려고 위치를 함께 들고 있습니다.
      .map((g, i) => ({ g, i }))
      // 이용 가능 → 이용 중 → 이용 불가 순으로 보여 줍니다.
      .sort((a, b) => rank[a.g.availability] - rank[b.g.availability] || a.i - b.i)
      .map(({ g }) => g)
  );
}

// 조건을 주소로 바꿉니다. 조건이 없으면 쿼리 없이 /games입니다.
export function kioskFilterHref(filter: KioskFilter) {
  const search = new URLSearchParams();
  // 고른 조건만 주소에 남깁니다.
  if (filter.players) search.set("players", String(filter.players));
  if (filter.category) search.set("category", filter.category);
  if (filter.availableOnly) search.set("available", "1");
  const query = search.toString();
  return query ? `/games?${query}` : "/games";
}
