import { and, asc, count, eq, gte, inArray, max, or } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { toWaitlistEntry } from "@/db/mappers";
import { cafes, waitlistEntries } from "@/db/schema";
import { phoneLast4 } from "@/entities/guest";
import { startOfKstDay } from "@/shared/lib/kst-time";

import { canChangeWaitlist, type WaitlistInput } from "@/entities/waitlist";
import { ACTIVE_WAITLIST_STATUSES, type WaitlistEntry, type WaitlistStatus } from "@/entities/waitlist";

// - not-found: 그 매장에 없는 대기
// - closed-cafe: 폐점 매장
// - duplicate: 같은 전화번호가 이미 줄에 있음
// - finished: 이미 입장·이탈로 끝남
// - invalid-transition: 그 상태로 바꿀 수 없음(예: 호출함 → 대기 중)
// - changed: 확인하는 사이 다른 직원이 먼저 상태를 바꿈(다시 보고 처리)
export type WaitlistError = "not-found" | "closed-cafe" | "duplicate" | "finished" | "invalid-transition" | "changed";

// 키오스크에 보여 줄 내 대기: 앞에 남은 팀 수와 함께.
export type WaitlistPosition = WaitlistEntry & { ahead: number };

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface WaitlistRepository {
  // 오늘(한국 날짜) 그 매장의 대기 전부, 등록순.
  listToday(cafeId: string, now: Date): Promise<WaitlistEntry[]>;
  add(cafeId: string, input: WaitlistInput, now: Date): Promise<WaitlistPosition | WaitlistError>;
  setStatus(cafeId: string, id: string, status: WaitlistStatus, now: Date): Promise<WaitlistEntry | WaitlistError>;
  // 키오스크: 줄에 있는 팀 수.
  countActive(cafeId: string): Promise<number>;
  // 키오스크: 전화번호 뒷자리로 내 순서 찾기.
  findForKiosk(cafeId: string, last4: string): Promise<WaitlistPosition[]>;
}

export function createWaitlistRepository(db: Database): WaitlistRepository {
  const isActive = (status: WaitlistStatus) => ACTIVE_WAITLIST_STATUSES.includes(status);
  const activeIn = (cafeId: string) =>
    and(eq(waitlistEntries.cafeId, cafeId), inArray(waitlistEntries.status, [...ACTIVE_WAITLIST_STATUSES]));
  // 오늘 등록했거나 아직 줄에 남은 대기: 직원 화면에 함께 보이는 범위.
  const todaysBoard = (cafeId: string, now: Date) =>
    and(
      eq(waitlistEntries.cafeId, cafeId),
      or(
        gte(waitlistEntries.createdAt, new Date(startOfKstDay(now.getTime()))),
        inArray(waitlistEntries.status, [...ACTIVE_WAITLIST_STATUSES]),
      ),
    );
  // 줄에 있는 팀, 먼저 온 순.
  const activeList = async (cafeId: string) =>
    (
      await db
        .select()
        .from(waitlistEntries)
        .where(activeIn(cafeId))
        .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.number))
    ).map(toWaitlistEntry);
  const withAhead = (entry: WaitlistEntry, line: WaitlistEntry[]): WaitlistPosition => ({
    ...entry,
    ahead: line.findIndex((e) => e.id === entry.id),
  });

  return {
    async listToday(cafeId, now) {
      const rows = await db
        .select()
        .from(waitlistEntries)
        .where(todaysBoard(cafeId, now))
        .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.number));
      // 읽은 행을 대기 항목으로 바꿉니다.
      return rows.map(toWaitlistEntry);
    },

    async add(cafeId, input, now) {
      // 같은 매장의 동시 등록이 같은 번호를 받지 않도록 매장 줄을 잠급니다.
      const result = await db.transaction(async (tx) => {
        const [cafe] = await tx
          .select()
          .from(cafes)
          .where(and(eq(cafes.id, cafeId), eq(cafes.status, "open")))
          .for("update");
        // 폐점했거나 없는 매장이면 등록할 수 없습니다.
        if (!cafe) return "closed-cafe" as const;
        // 같은 전화번호가 이미 줄에 있는지 확인.
        const [dup] = await tx
          .select({ id: waitlistEntries.id })
          .from(waitlistEntries)
          .where(and(activeIn(cafeId), eq(waitlistEntries.phone, input.phone)));
        // 이미 줄에 있으면 거절.
        if (dup) return "duplicate" as const;
        // 번호는 날마다 새로 시작하되, 자정을 넘겨 줄에 남은 손님과는 겹치지 않게 이어서 매깁니다.
        const [{ last }] = await tx
          .select({ last: max(waitlistEntries.number) })
          .from(waitlistEntries)
          .where(todaysBoard(cafeId, now));
        // 다음 번호로 줄에 세웁니다.
        const [row] = await tx
          .insert(waitlistEntries)
          .values({ ...input, id: newId("w"), cafeId, number: (last ?? 0) + 1, createdAt: now, status: "waiting" })
          .returning();
        return toWaitlistEntry(row);
      });
      // 문자열이면 실패 이유입니다.
      if (typeof result === "string") return result;
      // 앞에 몇 팀이 있는지 붙여서 돌려줍니다.
      return withAhead(result, await activeList(cafeId));
    },

    async setStatus(cafeId, id, status, now) {
      const where = and(eq(waitlistEntries.id, id), eq(waitlistEntries.cafeId, cafeId));
      const [current] = await db.select().from(waitlistEntries).where(where);
      // 없는 대기.
      if (!current) return "not-found";
      // 입장·이탈로 끝난 대기.
      if (!isActive(current.status)) return "finished";
      // 허용되지 않는 상태 전이.
      if (!canChangeWaitlist(current.status, status)) return "invalid-transition";
      // 읽은 뒤 상태가 그대로일 때만 바꿉니다. 두 직원이 동시에 '입장'과 '이탈'을 누르면 나중 것은 막습니다.
      const [row] = await db
        .update(waitlistEntries)
        .set({
          status,
          // 호출하면 호출 시각을 남기고, 아니면 이전 값을 유지.
          calledAt: status === "called" ? now : current.calledAt,
          // 줄을 떠나는 상태(입장·이탈)가 되면 끝난 시각을 남깁니다.
          closedAt: isActive(status) ? null : now,
        })
        .where(and(where, eq(waitlistEntries.status, current.status)))
        .returning();
      return row ? toWaitlistEntry(row) : "changed";
    },

    async countActive(cafeId) {
      // 줄에 있는 팀 수.
      const [{ n }] = await db.select({ n: count() }).from(waitlistEntries).where(activeIn(cafeId));
      return n;
    },

    async findForKiosk(cafeId, last4) {
      // 줄을 먼저 읽고 내 번호의 대기만 남깁니다.
      const line = await activeList(cafeId);
      return line.filter((e) => phoneLast4(e.phone) === last4).map((e) => withAhead(e, line));
    },
  };
}
