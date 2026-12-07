import { and, count, eq, inArray, isNull, notInArray } from "drizzle-orm";

import type { Database } from "@/db/index";
import { toCafe, toGame, toInventoryItem } from "@/db/mappers";
import { cafes, games, inventoryItems, playSessions } from "@/db/schema";
import { nextVersion } from "@/db/version";
import type { Cafe } from "@/entities/cafe";
import { byGameName, matchesGame } from "@/server/games/repository";
import { GAME_CATEGORIES, type BoardGame } from "@/entities/game";
import { slice, type ListRange, type ListResult } from "@/shared/lib/list";

import type {
  InventoryEntry,
  InventoryFilter,
  InventoryItem,
  InventoryStatus,
  InventorySummary,
} from "@/entities/inventory";

// 인원수 구간. 마지막은 "max명 이상"입니다.
const PLAYER_BUCKETS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

// 최소 플레이 시간 구간(분). 각 구간의 상한, 마지막은 상한 없음.
const PLAY_TIME_BUCKETS = [
  { label: "30분 이하", max: 30 },
  { label: "31–60분", max: 60 },
  { label: "61–90분", max: 90 },
  { label: "91–120분", max: 120 },
  { label: "120분 초과", max: Infinity },
] as const;

// 게임 목록 → 인원수별·플레이 시간별 분포.
export function distributions(games: BoardGame[]) {
  const last = PLAYER_BUCKETS[PLAYER_BUCKETS.length - 1];
  return {
    players: PLAYER_BUCKETS.map((n) => ({
      label: n === last ? `${n}명 이상` : `${n}명`,
      gameCount: games.filter((g) => (n === last ? g.maxPlayers >= n : g.minPlayers <= n && n <= g.maxPlayers)).length,
    })),
    playTime: PLAY_TIME_BUCKETS.map(({ label, max }, i) => {
      const min = i === 0 ? 0 : PLAY_TIME_BUCKETS[i - 1].max;
      return {
        label,
        gameCount: games.filter((g) => g.playTimeMin > min && g.playTimeMin <= max).length,
      };
    }),
  };
}

// 수정할 값(수량·상태 중 바꿀 것만).
export type InventoryUpdate = { quantity?: number; status?: InventoryStatus };

// - not-found: 그 매장에 없는 게임
// - in-use: 이용 중인 박스가 있어 제외할 수 없거나, 이용 중인 수보다 적게 줄이려 함
// - changed: 수정 폼을 연 뒤 다른 직원이 먼저 수량·상태를 바꿈(버전이 다름)
// 상태(점검 중·폐기)는 이용 중이어도 바꿀 수 있습니다. 새로 빌려주지 않을 뿐, 지금 쓰는 박스는 반납받습니다.
export type InventoryChangeError = "not-found" | "in-use" | "changed";

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface InventoryRepository {
  list(cafeId: string, filter?: InventoryFilter, range?: ListRange): Promise<ListResult<InventoryEntry>>;
  // 매장에 아직 없는 카탈로그 게임(추가 후보).
  listAddable(cafeId: string, q?: string, limit?: number): Promise<BoardGame[]>;
  // 이미 있거나 매장·게임이 없으면 null.
  add(cafeId: string, gameId: string, quantity: number): Promise<InventoryEntry | null>;
  get(cafeId: string, gameId: string): Promise<InventoryEntry | null>;
  // version을 주면(수정 폼) 그 버전일 때만 바꿉니다. 상태 메뉴처럼 한 값만 바로 바꿀 때는 주지 않습니다.
  update(
    cafeId: string,
    gameId: string,
    patch: InventoryUpdate,
    version?: number,
  ): Promise<InventoryEntry | InventoryChangeError>;
  remove(cafeId: string, gameId: string): Promise<true | InventoryChangeError>;
  // cafeIds 매장들의 요약. 대시보드에서 씁니다.
  summarize(cafeIds: string[], maintenanceLimit?: number): Promise<InventorySummary>;
}

// cafeId 매장에서 지금 이용 중(반납 전)인 박스 수, 게임별.
export async function countInUse(db: Database, cafeId: string, gameIds?: string[]) {
  // 반납 전 이용 기록을 게임별로 셉니다.
  const rows = await db
    .select({ gameId: playSessions.gameId, n: count() })
    .from(playSessions)
    .where(
      and(
        eq(playSessions.cafeId, cafeId),
        isNull(playSessions.returnedAt),
        // 게임을 지정했으면 그 게임들만.
        gameIds ? inArray(playSessions.gameId, gameIds) : undefined,
      ),
    )
    .groupBy(playSessions.gameId);
  // 게임 id → 이용 중 수.
  return new Map(rows.map((r) => [r.gameId, r.n]));
}

export function createInventoryRepository(db: Database): InventoryRepository {
  // 매장+게임으로 재고 한 줄을 가리키는 조건.
  const key = (cafeId: string, gameId: string) =>
    and(eq(inventoryItems.cafeId, cafeId), eq(inventoryItems.gameId, gameId));

  // 재고 한 줄 + 게임 + 이용 중 수. lock: 트랜잭션 안에서 그 재고 줄을 잠급니다.
  // 대여 시작(plays.start)도 같은 줄을 잠그므로, 수량을 줄이거나 제외하는 사이 새로 빌려줘 "보유 2개에 이용 중 3개"가 되는 일을 막습니다.
  async function entryOf(
    database: Database,
    cafeId: string,
    gameId: string,
    { lock = false } = {},
  ): Promise<InventoryEntry | null> {
    const query = database
      .select()
      .from(inventoryItems)
      .innerJoin(games, eq(games.id, inventoryItems.gameId))
      .where(key(cafeId, gameId))
      .$dynamic();
    // lock이면 그 재고 줄을 잠급니다(트랜잭션 안에서만 의미가 있음).
    const [row] = await (lock ? query.for("update", { of: inventoryItems }) : query);
    if (!row) return null;
    // 이용 중인 수를 함께 읽어 붙입니다.
    const inUse = (await countInUse(database, cafeId, [gameId])).get(gameId) ?? 0;
    return { ...toInventoryItem(row.inventory_items), game: toGame(row.games), inUse };
  }

  return {
    async list(cafeId, filter = {}, range) {
      // 재고와 이용 중 수를 동시에 읽습니다.
      const [rows, inUse] = await Promise.all([
        db
          .select()
          .from(inventoryItems)
          .innerJoin(games, eq(games.id, inventoryItems.gameId))
          .where(
            and(
              eq(inventoryItems.cafeId, cafeId),
              // 상태를 골랐으면 그 상태만.
              filter.status ? eq(inventoryItems.status, filter.status) : undefined,
            ),
          ),
        countInUse(db, cafeId),
      ]);
      // 읽은 행을 화면용 재고 항목으로 바꿉니다.
      const entries = rows
        .map((r) => ({
          ...toInventoryItem(r.inventory_items),
          game: toGame(r.games),
          inUse: inUse.get(r.inventory_items.gameId) ?? 0,
        }))
        // 이름·카테고리 검색은 메모리에서 거릅니다.
        .filter((e) => matchesGame(e.game, filter))
        // 게임 이름순으로 정렬.
        .sort((a, b) => byGameName(a.game, b.game));
      return slice(entries, range);
    },

    async listAddable(cafeId, q, limit = 20) {
      // 이 매장이 이미 가진 게임 id 목록.
      const owned = db
        .select({ gameId: inventoryItems.gameId })
        .from(inventoryItems)
        .where(eq(inventoryItems.cafeId, cafeId));
      // 그 목록에 없는 게임만 후보입니다.
      const rows = await db.select().from(games).where(notInArray(games.id, owned));
      return rows
        .map(toGame)
        .filter((g) => matchesGame(g, { q }))
        .sort(byGameName)
        .slice(0, limit);
    },

    async add(cafeId, gameId, quantity) {
      // 게임과 매장이 모두 있는지 확인.
      const [[game], [cafe]] = await Promise.all([
        db.select().from(games).where(eq(games.id, gameId)),
        db.select().from(cafes).where(eq(cafes.id, cafeId)),
      ]);
      // 없는 게임이나 매장이면 null.
      if (!game || !cafe) return null;
      const [row] = await db
        .insert(inventoryItems)
        .values({ cafeId, gameId, quantity, status: "available", updatedAt: new Date() })
        // 이미 가진 게임이면 넣지 않습니다(null로 돌아감).
        .onConflictDoNothing()
        .returning();
      return row ? { ...toInventoryItem(row), game: toGame(game), inUse: 0 } : null;
    },

    async get(cafeId, gameId) {
      return entryOf(db, cafeId, gameId);
    },

    async update(cafeId, gameId, patch, version) {
      return db.transaction(async (tx) => {
        // 줄을 잠근 뒤 비교하므로 확인과 쓰기 사이에 다른 변경이 끼지 않습니다.
        const current = await entryOf(tx, cafeId, gameId, { lock: true });
        if (!current) return "not-found" as const;
        if (version !== undefined && current.version !== version) return "changed" as const;
        // 이용 중인 박스보다 적게 줄일 수 없습니다.
        if (patch.quantity !== undefined && patch.quantity < current.inUse) return "in-use" as const;
        const [row] = await tx
          .update(inventoryItems)
          // 수량·상태를 바꾸고 갱신 시각과 새 버전을 남깁니다.
          .set({ ...patch, updatedAt: new Date(), version: nextVersion() })
          .where(key(cafeId, gameId))
          .returning();
        return { ...toInventoryItem(row), game: current.game, inUse: current.inUse };
      });
    },

    async remove(cafeId, gameId) {
      return db.transaction(async (tx) => {
        const current = await entryOf(tx, cafeId, gameId, { lock: true });
        if (!current) return "not-found" as const;
        // 이용 중인 박스가 있으면 제외할 수 없습니다.
        if (current.inUse > 0) return "in-use" as const;
        await tx.delete(inventoryItems).where(key(cafeId, gameId));
        return true as const;
      });
    },

    async summarize(cafeIds, maintenanceLimit = 5) {
      // 매장이 없으면 빈 요약.
      if (cafeIds.length === 0) return summarizeRows([], [], new Map(), maintenanceLimit);
      const [cafeRows, rows] = await Promise.all([
        // 범위 안 매장과 그 재고·게임을 동시에 읽습니다.
        db.select().from(cafes).where(inArray(cafes.id, cafeIds)),
        db
          .select()
          .from(inventoryItems)
          .innerJoin(games, eq(games.id, inventoryItems.gameId))
          .where(inArray(inventoryItems.cafeId, cafeIds)),
      ]);
      // 매장 순서는 요청 순서(화면에서 정한 순서)를 따릅니다.
      const order = new Map(cafeIds.map((id, i) => [id, i]));
      // 요청한 순서대로 매장을 늘어놓습니다.
      const scoped = cafeRows.map(toCafe).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
      const gameById = new Map(rows.map((r) => [r.games.id, toGame(r.games)]));
      return summarizeRows(
        scoped,
        rows.map((r) => toInventoryItem(r.inventory_items)),
        gameById,
        maintenanceLimit,
      );
    },
  };
}

// 매장·재고·게임으로 대시보드 요약을 계산합니다(DB와 무관한 순수 함수).
function summarizeRows(
  scoped: Cafe[],
  items: InventoryItem[],
  games: Map<string, BoardGame>,
  maintenanceLimit: number,
): InventorySummary {
  const stats = (list: InventoryItem[]) => ({
    gameCount: list.length,
    // 폐기한 박스는 보유 박스에서 뺍니다.
    boxCount: list.filter((i) => i.status !== "retired").reduce((sum, i) => sum + i.quantity, 0),
    maintenanceCount: list.filter((i) => i.status === "maintenance").length,
    retiredCount: list.filter((i) => i.status === "retired").length,
  });
  // 유형마다 폐기 제외 게임 종류와 박스를 셉니다.
  const categories = GAME_CATEGORIES.map((category) => {
    const inCategory = items.filter(
      (i) => i.status !== "retired" && games.get(i.gameId)!.categories.includes(category),
    );
    return {
      category,
      gameCount: new Set(inCategory.map((i) => i.gameId)).size,
      boxCount: inCategory.reduce((sum, i) => sum + i.quantity, 0),
    };
  });
  const cafeById = new Map(scoped.map((c) => [c.id, c]));
  // 점검 중인 항목을 최근 변경 순으로 몇 건만 보여 줍니다.
  const maintenance = items
    .filter((i) => i.status === "maintenance")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, maintenanceLimit)
    .map((i) => ({ ...i, game: { ...games.get(i.gameId)! }, inUse: 0, cafe: { ...cafeById.get(i.cafeId)! } }));
  // 폐기를 뺀 게임 종류(중복 제거)로 분포를 계산합니다.
  const activeGames = [...new Set(items.filter((i) => i.status !== "retired").map((i) => i.gameId))].map((id) =>
    games.get(id)!,
  );
  return {
    ...distributions(activeGames),
    cafes: scoped.map((cafe) => ({ cafe: { ...cafe }, ...stats(items.filter((i) => i.cafeId === cafe.id)) })),
    totals: {
      cafeCount: scoped.length,
      ...stats(items),
      // 여러 매장이 같은 게임을 가져도 종류는 하나로 셉니다.
      gameCount: new Set(items.map((i) => i.gameId)).size,
    },
    categories,
    maintenance,
  };
}
