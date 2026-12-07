import { and, count, eq, isNull, ne } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { toCafe } from "@/db/mappers";
import { cafes, inventoryItems, playSessions, users } from "@/db/schema";
import { nextVersion } from "@/db/version";

import type { CafeInput, Cafe, CafeOverview, CafeStatus } from "@/entities/cafe";

// changed: 수정 폼을 연 뒤 다른 관리자가 먼저 고치거나 폐점·운영 재개했습니다.
export type CafeSaveError = "not-found" | "duplicate-name" | "changed";
export type CafeStatusError = "not-found" | "in-use";

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface CafeRepository {
  // 모든 매장(폐점 포함), 개점일·이름순.
  list(): Promise<Cafe[]>;
  get(id: string): Promise<Cafe | null>;
  // 매장 관리 화면용: 운영 중인 매장 먼저, 보유 게임·직원·이용 중 수와 함께.
  overview(): Promise<CafeOverview[]>;
  create(input: CafeInput): Promise<Cafe | "duplicate-name">;
  // version: 수정 폼을 연 시점의 버전. 그사이 바뀌었으면 덮어쓰지 않고 "changed"입니다.
  update(id: string, input: CafeInput, version: number): Promise<Cafe | CafeSaveError>;
  // 이용 중인 게임이 있으면 폐점할 수 없습니다.
  setStatus(id: string, status: CafeStatus): Promise<Cafe | CafeStatusError>;
}

// 공백을 무시하고 같은 이름인지 봅니다.
const sameName = (a: string, b: string) => a.replace(/\s/g, "") === b.replace(/\s/g, "");
// 개점일 순, 같으면 이름순.
const byOpening = (a: Cafe, b: Cafe) => a.openedAt.localeCompare(b.openedAt) || a.name.localeCompare(b.name, "ko");

export function createCafeRepository(db: Database): CafeRepository {
  // 같은 이름의 매장이 있는지(공백 무시). exceptId는 수정 중인 매장 자신입니다.
  async function nameTaken(name: string, exceptId?: string) {
    const rows = await db
      .select({ name: cafes.name })
      .from(cafes)
      .where(exceptId ? ne(cafes.id, exceptId) : undefined);
    return rows.some((r) => sameName(r.name, name));
  }
  // 쿼리 결과를 매장 id → 수 맵으로 바꿉니다.
  const countBy = async (query: Promise<{ cafeId: string | null; n: number }[]>) =>
    new Map((await query).flatMap((r) => (r.cafeId ? [[r.cafeId, r.n] as const] : [])));

  return {
    async list() {
      return (await db.select().from(cafes)).map(toCafe).sort(byOpening);
    },

    async get(id) {
      const [row] = await db.select().from(cafes).where(eq(cafes.id, id));
      return row ? toCafe(row) : null;
    },

    async overview() {
      // 목록과 보유 게임·직원·이용 중 수를 동시에 읽습니다.
      const [list, gameCounts, staffCounts, inUseCounts] = await Promise.all([
        this.list(),
        countBy(
          db.select({ cafeId: inventoryItems.cafeId, n: count() }).from(inventoryItems).groupBy(inventoryItems.cafeId),
        ),
        countBy(
          db
            .select({ cafeId: users.cafeId, n: count() })
            .from(users)
            // 재직 중인 스태프만 셉니다.
            .where(and(eq(users.active, true), eq(users.role, "staff")))
            .groupBy(users.cafeId),
        ),
        countBy(
          db
            .select({ cafeId: playSessions.cafeId, n: count() })
            .from(playSessions)
            // 반납 전 이용 기록만 셉니다.
            .where(isNull(playSessions.returnedAt))
            .groupBy(playSessions.cafeId),
        ),
      ]);
      return (
        list
          .map((c) => ({
            ...c,
            gameCount: gameCounts.get(c.id) ?? 0,
            staffCount: staffCounts.get(c.id) ?? 0,
            inUseCount: inUseCounts.get(c.id) ?? 0,
          }))
          // 운영 중인 매장을 앞으로 보냅니다.
          .sort((a, b) => Number(a.status === "closed") - Number(b.status === "closed"))
      );
    },

    async create(input) {
      // 같은 이름의 매장이 있으면 등록하지 않습니다.
      if (await nameTaken(input.name)) return "duplicate-name";
      const [row] = await db
        .insert(cafes)
        .values({
          ...input,
          id: newId("c"),
          // 폼에서 비운 선택 항목(주소·전화번호)은 지웁니다.
          address: input.address ?? null,
          phone: input.phone ?? null,
          status: "open",
        })
        .returning();
      return toCafe(row);
    },

    async update(id, input, version) {
      const current = await this.get(id);
      // 없는 매장.
      if (!current) return "not-found";
      // 폼을 연 뒤 다른 관리자가 먼저 고쳤으면 거절.
      if (current.version !== version) return "changed";
      if (await nameTaken(input.name, id)) return "duplicate-name";
      const [row] = await db
        .update(cafes)
        .set({
          ...input,
          // 폼에서 비운 선택 항목(주소·전화번호)은 지웁니다.
          address: input.address ?? null,
          phone: input.phone ?? null,
          version: nextVersion(),
        })
        // 읽은 버전과 같을 때만 갱신합니다.
        .where(and(eq(cafes.id, id), eq(cafes.version, version)))
        .returning();
      return row ? toCafe(row) : "changed";
    },

    async setStatus(id, status) {
      if (!(await this.get(id))) return "not-found";
      // 폐점하려면
      if (status === "closed") {
        // 이용 중인 게임이 있는지 확인합니다.
        const [{ n }] = await db
          .select({ n: count() })
          .from(playSessions)
          .where(and(eq(playSessions.cafeId, id), isNull(playSessions.returnedAt)));
        if (n > 0) return "in-use";
      }
      const [row] = await db
        .update(cafes)
        // 폐점하면 폐점 시각을 남기고 운영 재개하면 비웁니다.
        .set({ status, closedAt: status === "closed" ? new Date() : null, version: nextVersion() })
        .where(eq(cafes.id, id))
        .returning();
      return toCafe(row);
    },
  };
}
