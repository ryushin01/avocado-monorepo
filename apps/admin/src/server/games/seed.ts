import type { New } from "@/db/mappers";
import { CATALOG_GAMES, type CatalogGame } from "@avocado/domain/catalog";

import type { BoardGame } from "@/entities/game";

// 시드 한 건: 공통 카탈로그에서 id·등록 시각·버전을 뺀 값.
type Seed = Omit<BoardGame, "id" | "createdAt" | "version">;

// 공통 카탈로그(avocado 변환 결과)에서 백오피스가 쓰는 항목만 고릅니다.
const toSeed = (g: CatalogGame): Seed => ({
  bggId: g.bggId,
  name: g.name,
  englishName: g.englishName,
  imageUrl: g.imageUrl,
  thumbnailUrl: g.thumbnailUrl,
  categories: [...g.categories],
  minPlayers: g.minPlayers,
  maxPlayers: g.maxPlayers,
  playTimeMin: g.playTimeMin,
  playTimeMax: g.playTimeMax,
  difficulty: g.difficulty,
});

// 공통 카탈로그의 모든 게임을 시드로 만듭니다. 등록 시각은 고정 기준일에서 한 시간씩 늘려 매번 같은 결과가 나옵니다.
export function createSeedGames(seeds: Seed[] = CATALOG_GAMES.map(toSeed)): New<BoardGame>[] {
  const base = Date.UTC(2026, 9, 1);
  return seeds.map((seed, i) => ({
    ...seed,
    id: `g_${i + 1}`,
    createdAt: new Date(base + i * 3_600_000).toISOString(),
  }));
}
