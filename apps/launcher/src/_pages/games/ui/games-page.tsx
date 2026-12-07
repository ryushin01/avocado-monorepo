// 게임 둘러보기 화면(서버 컴포넌트). 주소 쿼리로 거르므로 새로고침·뒤로 가기에도 조건이 남습니다.
import { Suspense } from "react";

import { Skeleton } from "@avocado/ui/components/skeleton";
import { cn } from "@avocado/ui/lib/utils";

import { ConnectionError } from "@/shared/ui/connection-error";
import { IdleReturn } from "@/shared/ui/idle-return";
import { KIOSK_GUTTER, KioskDivider, KioskHeader, MonoLabel } from "@/shared/ui/kiosk-header";
import { fetchCafeGamesOrSnapshot } from "@/shared/api/index.server";
import { OfflineDataNotice } from "@/shared/ui/offline-data-notice";
import { filterKioskGames, parseKioskFilter } from "../model/filter-games";
import { FilterChips } from "./filter-chips";
import { GameCard } from "./game-card";

// 화면 틀(머리글·본문)은 바로 그리고, 데이터가 필요한 부분만 Suspense로 스트리밍합니다.
export default function GamesPage({ searchParams }: PageProps<"/games">) {
  return (
    <>
      <KioskHeader current="games" />
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "flex w-full flex-col gap-10 pt-4 pb-16 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          KIOSK_GUTTER,
        )}
      >
        <IdleReturn />
        {/* 목록을 받는 동안 카드 자리를 보여 줍니다. */}
        <Suspense fallback={<GamesSkeleton />}>
          <GamesContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

// searchParams와 게임 목록을 함께 기다립니다(차례로 기다리지 않음). 백오피스에 닿지 못하면 저장해 둔 목록을 씁니다.
async function GamesContent({ searchParams }: Pick<PageProps<"/games">, "searchParams">) {
  // 필터와 게임 목록(연결 안 되면 오프라인 목록)을 동시에 읽습니다.
  const [params, result] = await Promise.all([searchParams, fetchCafeGamesOrSnapshot()]);
  // 매장 설정이 없거나 거절되면 연결 오류 안내를 그립니다.
  if (!result.ok) return <ConnectionError reason={result.reason} />;

  const filter = parseKioskFilter(params);
  const games = filterKioskGames(result.data.games, filter);
  return (
    <>
      <div className="grid items-end gap-6 md:grid-cols-[1fr_auto]">
        <h1 className="kiosk-rise text-[clamp(2.75rem,6vw,4.25rem)] leading-[1.05] tracking-[-0.02em]">
          <span>
            <span className="font-serif font-light uppercase">{result.data.cafe.name}</span>{" "}
            <span className="font-medium">보유 게임</span>
          </span>
        </h1>
        <p className="flex items-baseline gap-2 pb-2 tabular-nums">
          <MonoLabel>
            찾은 게임 <span aria-hidden>►</span>
          </MonoLabel>
          <span className="text-2xl">{games.length}종</span>
        </p>
      </div>
      {/* 오프라인 목록이면 안내를 보여 주고, 이용 상태는 모르므로 배지를 숨깁니다. */}
      {result.offline && <OfflineDataNotice />}
      <FilterChips filter={filter} />
      <KioskDivider />
      {games.length === 0 ? (
        <p className="rounded-[10px] border border-input p-10 text-center text-lg text-muted-foreground">
          조건에 맞는 게임이 없습니다. 조건을 바꿔보세요.
        </p>
      ) : (
        <ul className="grid gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-8 md:grid-cols-2 xl:grid-cols-3">
          {games.map((game, i) => (
            <li key={game.id}>
              <GameCard game={game} index={i + 1} showAvailability={!result.offline} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// 불러오는 동안의 카드 자리(6장)
function GamesSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-36 rounded-[5px]" />
      ))}
    </div>
  );
}
