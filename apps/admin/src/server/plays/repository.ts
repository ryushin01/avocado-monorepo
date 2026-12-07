import { subDays } from "date-fns/subDays";
import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, lt } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { toGame, toPlay } from "@/db/mappers";
import { cafes, games, inventoryItems, playSessions } from "@/db/schema";
import { byGameName, gameNameLike } from "@/server/games/repository";
import { countInUse } from "@/server/inventory/repository";
import type { ListRange, ListResult } from "@/shared/lib/list";

import type {
  PlayStartInput,
  PlayEntry,
  PlayHistoryFilter,
  PlayUsageSummary,
  PopularGame,
  RentableGame,
} from "@/entities/play";
import { inKst, kstDayRange, startOfKstDay } from "@/shared/lib/kst-time";

// - unavailable: 이용 가능 상태가 아니거나 남은 박스가 없음
// - closed: 폐점한 매장
export type PlayStartError = "not-found" | "unavailable" | "closed";

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface PlayRepository {
  // cafeIds 매장들의 now 기준 이용 현황(매장 순서는 cafeIds 순서).
  usage(cafeIds: string[], now: Date): Promise<PlayUsageSummary>;
  // [from, to) 기간에 cafeIds 매장에서 많이 이용된 게임 순위(이용 시작 기준).
  ranking(cafeIds: string[], range: { from: Date; to: Date }, limit?: number): Promise<PopularGame[]>;
  // 지금 이용 중, 먼저 시작한 순.
  listActive(cafeId: string): Promise<PlayEntry[]>;
  // 반납한 기록, 최근에 시작한 순.
  listHistory(cafeId: string, filter?: PlayHistoryFilter, range?: ListRange): Promise<ListResult<PlayEntry>>;
  // 지금 빌려줄 수 있는 게임, 이름순.
  listRentable(cafeId: string): Promise<RentableGame[]>;
  start(cafeId: string, input: PlayStartInput): Promise<PlayEntry | PlayStartError>;
  // 이용 중인 기록을 반납합니다. 없거나 이미 반납했으면 null.
  return(cafeId: string, id: string): Promise<PlayEntry | null>;
  // 잘못 입력한 이용 중 기록을 지웁니다. 없거나 이미 반납했으면 false.
  cancel(cafeId: string, id: string): Promise<boolean>;
}

export function createPlayRepository(db: Database): PlayRepository {
  const withGame = { play: playSessions, game: games };
  const toEntry = (r: { play: typeof playSessions.$inferSelect; game: typeof games.$inferSelect }): PlayEntry => ({
    ...toPlay(r.play),
    game: toGame(r.game),
  });
  const active = (cafeId: string, id: string) =>
    and(eq(playSessions.id, id), eq(playSessions.cafeId, cafeId), isNull(playSessions.returnedAt));

  async function rentable(cafeId: string): Promise<RentableGame[]> {
    const [rows, inUse] = await Promise.all([
      db
        .select()
        .from(inventoryItems)
        .innerJoin(games, eq(games.id, inventoryItems.gameId))
        .where(and(eq(inventoryItems.cafeId, cafeId), eq(inventoryItems.status, "available"))),
      countInUse(db, cafeId),
    ]);
    // 이용 가능 상태인 재고마다 남은 박스 수를 계산합니다.
    return rows.flatMap((r) => {
      // 남은 박스 = 보유 수량 - 지금 이용 중인 수.
      const available = r.inventory_items.quantity - (inUse.get(r.games.id) ?? 0);
      // 남은 박스가 있을 때만 빌려줄 수 있는 게임으로 올립니다.
      return available > 0 ? [{ game: toGame(r.games), available, quantity: r.inventory_items.quantity }] : [];
    });
  }

  return {
    async usage(cafeIds, now) {
      // 지금 시각 기준으로 오늘 0시와 7일 전을 구합니다.
      const nowTime = now.getTime();
      const todayStart = startOfKstDay(nowTime);
      const weekStart = subDays(nowTime, 7, { in: inKst }).getTime();
      // 매장별·전체 합계에 쓰는 빈 집계.
      const empty = () => ({ inUse: 0, today: 0, week: 0 });
      const byCafe = new Map(cafeIds.map((id) => [id, empty()]));
      const totals = empty();
      // 매장이 없으면 DB를 부르지 않습니다.
      if (cafeIds.length > 0) {
        const rows = await db
          .select({
            cafeId: playSessions.cafeId,
            startedAt: playSessions.startedAt,
            returnedAt: playSessions.returnedAt,
          })
          .from(playSessions)
          .where(
            and(
              inArray(playSessions.cafeId, cafeIds),
              gte(playSessions.startedAt, new Date(Math.min(todayStart, weekStart))),
            ),
          );
        // 7일보다 오래 이용 중인 기록도 '지금 이용 중'에 넣습니다.
        // 7일보다 오래 이용 중인 기록도 '지금 이용 중'에 넣습니다.
        const longActive = await db
          .select({ cafeId: playSessions.cafeId, n: count() })
          .from(playSessions)
          .where(
            and(
              inArray(playSessions.cafeId, cafeIds),
              isNull(playSessions.returnedAt),
              lt(playSessions.startedAt, new Date(Math.min(todayStart, weekStart))),
            ),
          )
          .groupBy(playSessions.cafeId);
        // 오래 이용 중인 기록을 이용 중 수에 더합니다.
        for (const r of longActive) {
          byCafe.get(r.cafeId)!.inUse += r.n;
          totals.inUse += r.n;
        }
        // 최근 기록을 훑으며 이용 중·오늘·7일 횟수를 셉니다.
        for (const r of rows) {
          const usage = byCafe.get(r.cafeId)!;
          const started = r.startedAt.getTime();
          // 지금보다 미래에 시작한 기록은 세지 않습니다.
          if (started > nowTime) continue;
          // 매장 집계와 전체 집계에 함께 더하는 도우미.
          const add = (key: keyof typeof totals) => {
            usage[key]++;
            totals[key]++;
          };
          // 반납 전이면 이용 중.
          if (!r.returnedAt) add("inUse");
          // 오늘 0시 이후에 시작했으면 오늘 이용.
          if (started >= todayStart) add("today");
          // 7일 안에 시작했으면 최근 7일 이용.
          if (started >= weekStart) add("week");
        }
      }
      return { totals, cafes: cafeIds.map((cafeId) => ({ cafeId, ...byCafe.get(cafeId)! })) };
    },

    async ranking(cafeIds, { from, to }, limit = 10) {
      if (cafeIds.length === 0) return [];
      // 게임별 이용 횟수를 DB에서 센다.
      const playCount = count();
      const rows = await db
        .select({ game: games, playCount })
        .from(playSessions)
        .innerJoin(games, eq(games.id, playSessions.gameId))
        .where(
          and(inArray(playSessions.cafeId, cafeIds), gte(playSessions.startedAt, from), lt(playSessions.startedAt, to)),
        )
        .groupBy(games.id);
      // 이용 횟수 순으로 정렬해 상위 limit개에 순위를 붙입니다.
      return (
        rows
          .map((r) => ({ game: toGame(r.game), playCount: r.playCount }))
          // 이용 횟수가 같으면 이름순.
          .sort((a, b) => b.playCount - a.playCount || byGameName(a.game, b.game))
          .slice(0, limit)
          .map((entry, i) => ({ rank: i + 1, ...entry }))
      );
    },

    async listActive(cafeId) {
      const rows = await db
        .select(withGame)
        .from(playSessions)
        .innerJoin(games, eq(games.id, playSessions.gameId))
        .where(and(eq(playSessions.cafeId, cafeId), isNull(playSessions.returnedAt)))
        .orderBy(asc(playSessions.startedAt));
      return rows.map(toEntry);
    },

    // 지난 기록은 운영 기간만큼 늘어나므로, 거르기·페이지 나누기·개수 세기를 모두 DB에서 합니다.
    async listHistory(cafeId, filter = {}, range) {
      // 날짜를 골랐으면 그날(한국 시간) 범위로 거릅니다.
      const day = filter.date ? kstDayRange(filter.date) : null;
      const where = and(
        eq(playSessions.cafeId, cafeId),
        // 반납한 기록만 지난 기록입니다.
        isNotNull(playSessions.returnedAt),
        day ? gte(playSessions.startedAt, new Date(day.from)) : undefined,
        day ? lt(playSessions.startedAt, new Date(day.to)) : undefined,
        // 게임 이름 검색(없으면 조건 없음).
        gameNameLike(filter.q),
      );
      const query = db
        .select(withGame)
        .from(playSessions)
        .innerJoin(games, eq(games.id, playSessions.gameId))
        .where(where)
        // 최근 시작한 순, 같으면 id 순서로 고정해 쪽을 넘겨도 순서가 흔들리지 않게 합니다.
        .orderBy(desc(playSessions.startedAt), desc(playSessions.id))
        .$dynamic();
      // 목록과 전체 개수를 동시에 읽습니다.
      const [rows, [{ total }]] = await Promise.all([
        // 쪽 범위가 있으면 그 쪽만 읽습니다.
        range ? query.limit(range.limit).offset(range.offset) : query,
        db
          .select({ total: count() })
          .from(playSessions)
          .innerJoin(games, eq(games.id, playSessions.gameId))
          .where(where),
      ]);
      return { items: rows.map(toEntry), total };
    },

    async listRentable(cafeId) {
      return (await rentable(cafeId)).sort((a, b) => byGameName(a.game, b.game));
    },

    async start(cafeId, input) {
      // 매장과 게임이 있는지 함께 확인합니다.
      const [[cafe], [game]] = await Promise.all([
        db.select().from(cafes).where(eq(cafes.id, cafeId)),
        db.select().from(games).where(eq(games.id, input.gameId)),
      ]);
      if (!cafe || !game) return "not-found";
      // 폐점한 매장은 이용을 시작할 수 없습니다.
      if (cafe.status !== "open") return "closed";
      // 마지막 박스를 두 직원이 동시에 빌려주지 않도록 재고 줄을 잠그고 확인합니다.
      return db.transaction(async (tx) => {
        const [item] = await tx
          .select()
          .from(inventoryItems)
          .where(and(eq(inventoryItems.cafeId, cafeId), eq(inventoryItems.gameId, input.gameId)))
          .for("update");
        // 이용 가능 상태가 아니면 빌려줄 수 없습니다.
        if (!item || item.status !== "available") return "unavailable" as const;
        // 지금 이용 중인 박스 수를 셉니다.
        const [{ n }] = await tx
          .select({ n: count() })
          .from(playSessions)
          .where(
            and(
              eq(playSessions.cafeId, cafeId),
              eq(playSessions.gameId, input.gameId),
              isNull(playSessions.returnedAt),
            ),
          );
        // 남은 박스가 없으면 거절.
        if (item.quantity - n <= 0) return "unavailable" as const;
        // 이용 기록을 새로 만듭니다.
        const [row] = await tx
          .insert(playSessions)
          .values({
            id: newId("p"),
            cafeId,
            gameId: input.gameId,
            startedAt: new Date(),
            playerCount: input.playerCount,
            table: input.table ?? null,
          })
          .returning();
        return { ...toPlay(row), game: toGame(game) };
      });
    },

    async return(cafeId, id) {
      // 반납 시각을 기록합니다(이미 반납했으면 0행).
      const [row] = await db.update(playSessions).set({ returnedAt: new Date() }).where(active(cafeId, id)).returning();
      // 없거나 이미 반납한 기록.
      if (!row) return null;
      const [game] = await db.select().from(games).where(eq(games.id, row.gameId));
      return { ...toPlay(row), game: toGame(game) };
    },

    async cancel(cafeId, id) {
      // 이용 중인 기록만 지웁니다.
      const rows = await db.delete(playSessions).where(active(cafeId, id)).returning({ id: playSessions.id });
      // 지운 줄이 있으면 성공.
      return rows.length > 0;
    },
  };
}
