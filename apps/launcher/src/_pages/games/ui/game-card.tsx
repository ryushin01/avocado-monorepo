// 게임 카드 한 장: 표지, 인원·시간·난이도, 이름, 이용 상태
import Image from "next/image";

import { GAME_DIFFICULTY_LABELS } from "@avocado/domain/catalog";
import type { KioskGame } from "@avocado/domain/kiosk";
import { cn } from "@avocado/ui/lib/utils";

import { MonoLabel } from "@/shared/ui/kiosk-header";
import { AvailabilityBadge } from "./availability-badge";

// 최소·최대가 같으면 숫자 하나만, 다르면 "2–4명"처럼 적습니다.
const range = (min: number, max: number, unit: string) => (min === max ? `${min}${unit}` : `${min}–${max}${unit}`);

// index는 카드 위의 순번, showAvailability는 이용 상태 배지를 보일지(오프라인 목록에서는 숨김)
export function GameCard({
  game,
  index,
  showAvailability = true,
}: {
  game: KioskGame;
  index?: number;
  showAvailability?: boolean;
}) {
  return (
    <article data-testid="kiosk-game" className="flex h-full gap-5 border-b border-input pb-5">
      {/* 표지 자리. 표지가 없으면 바탕 그림이 보이고, 지금 빌릴 수 없는 게임은 흐리게 보입니다. */}
      <div
        className={cn(
          "relative size-28 shrink-0 overflow-hidden rounded-[8px] bg-[url('/images/game-placeholder.png')] bg-cover bg-center",
          game.availability !== "available" && "opacity-50 grayscale",
        )}
      >
        {/* 표지는 장식이라 alt를 비우고(이름은 아래 제목이 전함), 백오피스가 준 외부 주소라 최적화 서버를 거치지 않습니다. */}
        {game.thumbnailUrl && <Image src={game.thumbnailUrl} alt="" fill unoptimized className="object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="flex items-baseline justify-between gap-3">
          {index !== undefined && <MonoLabel>Game /{String(index).padStart(2, "0")}</MonoLabel>}
          <MonoLabel className="ml-auto text-right">
            {range(game.minPlayers, game.maxPlayers, "명")} — {range(game.playTimeMin, game.playTimeMax, "분")} —{" "}
            {GAME_DIFFICULTY_LABELS[game.difficulty]}
          </MonoLabel>
        </p>
        <h2 className="truncate text-[1.625rem] leading-tight tracking-[-0.01em]">{game.name}</h2>
        {game.englishName && (
          <p lang="en" className="truncate font-serif text-base text-muted-foreground uppercase">
            {game.englishName}
          </p>
        )}
        {showAvailability && (
          <div className="mt-auto">
            <AvailabilityBadge game={game} />
          </div>
        )}
      </div>
    </article>
  );
}
