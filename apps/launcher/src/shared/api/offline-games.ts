// 백오피스에 닿지 못할 때 보여 줄 게임 목록. 함께 배포한 카탈로그로 만들며, 박스 수는 알 수 없어 0으로 둡니다.
import { CATALOG_GAMES } from "@avocado/domain/catalog";
import type { KioskCafeGames } from "@avocado/domain/kiosk";

// 키오스크 API와 같은 모양으로 만들어, 화면은 어디서 온 목록인지 신경 쓰지 않게 합니다.
export function offlineCafeGames(cafeId: string, now = new Date()): KioskCafeGames {
  return {
    cafe: { id: cafeId || "offline", name: "매장" },
    // 원본을 바꾸지 않게 복사한 뒤 한국어 이름순으로 정렬합니다.
    games: [...CATALOG_GAMES]
      .sort((a, b) => a.name.localeCompare(b.name, "ko"))
      .map((game) => ({
        // 백오피스 게임 id 규칙(bgg_<번호>)과 맞춥니다.
        id: `bgg_${game.bggId}`,
        name: game.name,
        englishName: game.englishName,
        thumbnailUrl: game.thumbnailUrl,
        categories: game.categories,
        minPlayers: game.minPlayers,
        maxPlayers: game.maxPlayers,
        playTimeMin: game.playTimeMin,
        playTimeMax: game.playTimeMax,
        difficulty: game.difficulty,
        // 매장 상태를 모르므로 "이용 가능"으로 두고 직원에게 묻도록 안내합니다(OfflineDataNotice).
        availability: "available",
        availableCount: 0,
      })),
    generatedAt: now.toISOString(),
  };
}
