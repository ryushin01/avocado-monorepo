import { addMinutes } from "date-fns/addMinutes";
import { isSameDay } from "date-fns/isSameDay";
import { subMinutes } from "date-fns/subMinutes";
import { and, asc, eq, getTableColumns, gt, gte, inArray, isNotNull, lt, ne } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { toCafe, toCafeTable, toReservation } from "@/db/mappers";
import { cafeTables, cafes, reservations } from "@/db/schema";
import { nextVersion } from "@/db/version";
import { phoneLast4 } from "@/entities/guest";
import { inKst, kstDayRange, toKstDate } from "@/shared/lib/kst-time";
import { omit } from "@/shared/lib/omit";

import {
  canChangeReservation,
  isBookableTime,
  kstStartsAt,
  ONLINE_BOOKING,
  onlineBookingTimes,
  pickTable,
  RESERVATION_MINUTES,
  seatProblem,
  SEATING_RESERVATION_STATUSES,
  type OnlineBookingInput,
  type ReservationInput,
  type TakenSeat,
} from "@/entities/reservation";
import { OPEN_RESERVATION_STATUSES, type Reservation, type ReservationStatus } from "@/entities/reservation";
import type { Cafe } from "@/entities/cafe";

// - not-found: 그 매장에 없는 예약
// - closed-cafe: 폐점 매장
// - past: 지난 시각으로 등록·변경
// - finished: 이미 입장·취소·노쇼로 끝난 예약
// - invalid-transition: 그 상태로 바꿀 수 없음(예: 확정 → 가예약)
// - too-early: 예약 시각 전에 노쇼 처리
// - changed: 확인하는 사이, 또는 수정 폼을 연 뒤에 다른 직원이 먼저 바꿈(다시 보고 처리)
// - no-table: 자동 배정할 빈 테이블이 그 시각에 없음
// - table-taken: 고른 테이블에 그 시각 앞뒤 2시간 안의 다른 예약이 있음
// - table-too-small: 고른 테이블의 좌석이 인원보다 적음
// - table-not-found: 그 매장에 없거나 쓰지 않는 테이블
export type ReservationError =
  | "not-found"
  | "closed-cafe"
  | "past"
  | "finished"
  | "invalid-transition"
  | "too-early"
  | "changed"
  | "no-table"
  | "table-taken"
  | "table-too-small"
  | "table-not-found";

// 손님 온라인 예약이 안 되는 이유
// - closed-cafe: 운영 중이 아닌 매장
// - outside-hours: 받는 날짜·시각(ONLINE_BOOKING)이 아니거나 너무 임박함
// - too-many: 온라인으로 받는 인원보다 많음
// - duplicate: 같은 휴대전화로 그날 이 매장에 끝나지 않은 예약이 있음
// - full: 그 시각에 일행이 앉을 빈 테이블이 없음
export type BookingFailure = "closed-cafe" | "outside-hours" | "too-many" | "duplicate" | "full";

// 온라인 예약 화면에 보여 줄 하루의 시각별 빈자리.
export type BookingAvailability = { cafe: Cafe; slots: { time: string; available: boolean }[] };

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface ReservationRepository {
  // date(한국 날짜) 하루의 예약, 시각순.
  listByDate(cafeId: string, date: string): Promise<Reservation[]>;
  create(cafeId: string, input: ReservationInput, now: Date): Promise<Reservation | ReservationError>;
  // 끝나지 않은 예약만 고칠 수 있습니다. 시각을 바꿀 때만 지난 시각인지 봅니다.
  // version: 수정 폼을 연 시점의 버전. 그사이 누가 고치거나 상태를 바꿨으면 덮어쓰지 않고 "changed"입니다.
  update(
    cafeId: string,
    id: string,
    input: ReservationInput,
    version: number,
    now: Date,
  ): Promise<Reservation | ReservationError>;
  setStatus(cafeId: string, id: string, status: ReservationStatus, now: Date): Promise<Reservation | ReservationError>;
  // 키오스크: 오늘 아직 끝나지 않은 예약 중 전화번호 뒷자리가 같은 것.
  findForKiosk(cafeId: string, last4: string, now: Date): Promise<Reservation[]>;
  // 키오스크: 손님이 도착을 알립니다. 뒷자리가 맞고 오늘 끝나지 않은 예약만 받습니다.
  checkIn(cafeId: string, id: string, last4: string, now: Date): Promise<Reservation | ReservationError>;
  // 손님 온라인 예약: 받는 날짜·시각·인원을 확인하고 빈 테이블을 자동으로 배정해 확정합니다.
  book(cafeId: string, input: OnlineBookingInput, now: Date): Promise<Reservation | BookingFailure>;
  // 온라인 예약 화면: date(한국 날짜)의 받는 시각마다 일행이 앉을 빈 테이블이 있는지. 운영 중이 아닌 매장이면 null.
  availability(cafeId: string, date: string, partySize: number, now: Date): Promise<BookingAvailability | null>;
}

// 그 시각 앞뒤로 예약 하나가 테이블을 쓰는 시간만큼 넓힌 범위 [시작, 끝](ms).
const seatingWindow = (from: number, to: number = from) => ({
  from: subMinutes(from, RESERVATION_MINUTES).getTime(),
  to: addMinutes(to, RESERVATION_MINUTES).getTime(),
});

export function createReservationRepository(db: Database): ReservationRepository {
  const isOpen = (r: Reservation) => OPEN_RESERVATION_STATUSES.includes(r.status);
  // 매장과 예약 id가 모두 맞는 행만 고르는 조건.
  const byId = (cafeId: string, id: string) => and(eq(reservations.id, id), eq(reservations.cafeId, cafeId));
  // 읽은 뒤 상태와 예약 시각이 그대로일 때만 바꿉니다. 두 직원이 동시에 바꾸면 나중 것이 앞의 변경을 덮지 않고,
  // 노쇼(예약 시각이 지나야 함)처럼 읽은 시각으로 판단한 변경이 그사이 바뀐 시각에 적용되지 않게 합니다.
  const unchanged = (r: Reservation) =>
    and(byId(r.cafeId, r.id), eq(reservations.status, r.status), eq(reservations.startsAt, new Date(r.startsAt)));
  const find = async (cafeId: string, id: string) => {
    // 한 줄을 읽습니다(없으면 null).
    const [row] = await db.select().from(reservations).where(byId(cafeId, id));
    return row ? toReservation(row) : null;
  };
  const onDay = (cafeId: string, date: string) => {
    // 그날 0시~다음날 0시(한국 시간) 범위.
    const { from, to } = kstDayRange(date);
    return and(
      eq(reservations.cafeId, cafeId),
      // 시작 시각이 그날 안에 있는 예약만.
      gte(reservations.startsAt, new Date(from)),
      lt(reservations.startsAt, new Date(to)),
    );
  };
  // 예약과 배정 테이블 이름을 함께 읽습니다.
  const withTable = () =>
    db
      // 예약 열에 배정된 테이블 이름을 덧붙입니다.
      .select({ ...getTableColumns(reservations), tableLabel: cafeTables.label })
      .from(reservations)
      // 테이블을 배정하지 않은 예약도 나오도록 left join.
      .leftJoin(cafeTables, eq(cafeTables.id, reservations.tableId));
  // 읽은 행에서 테이블 이름을 따로 떼어 도메인 예약으로 바꿉니다.
  const toListed = ({ tableLabel, ...row }: typeof reservations.$inferSelect & { tableLabel: string | null }) =>
    toReservation(row, tableLabel);

  // 운영 중인 매장 줄을 잠급니다. 테이블 배정과 등록을 같은 트랜잭션에서 하므로, 두 예약이 동시에 같은 테이블을 받지 않습니다(대기 번호 발급과 같은 방식).
  // 운영 중이 아니면 null.
  const lockOpenCafe = async (q: Database, cafeId: string) => {
    // 매장 한 줄을 잠그는 쿼리(for update).
    const [cafe] = await q
      .select()
      .from(cafes)
      // 운영 중인 매장만.
      .where(and(eq(cafes.id, cafeId), eq(cafes.status, "open")))
      .for("update");
    return cafe ?? null;
  };
  // 운영 여부와 관계없이 매장 줄을 잠급니다(수정: 폐점한 매장의 지난 예약을 고칠 때도 테이블 배정이 겹치지 않게).
  const lockCafe = (q: Database, cafeId: string) =>
    q.select({ id: cafes.id }).from(cafes).where(eq(cafes.id, cafeId)).for("update");

  // from~to에 시작하는 예약 중 테이블을 차지한 것(exceptId: 고치는 예약 자신은 뺍니다).
  const takenBetween = async (
    q: Database,
    cafeId: string,
    from: number,
    to: number,
    exceptId?: string,
  ): Promise<TakenSeat[]> =>
    (
      await q
        .select({ tableId: reservations.tableId, startsAt: reservations.startsAt })
        .from(reservations)
        .where(
          and(
            eq(reservations.cafeId, cafeId),
            // 테이블이 배정된 예약만.
            isNotNull(reservations.tableId),
            // 자리를 차지하는 상태(가예약·확정·입장)만.
            inArray(reservations.status, [...SEATING_RESERVATION_STATUSES]),
            // 시작이 from 이후 ~ to 이전인 예약.
            gt(reservations.startsAt, new Date(from)),
            lt(reservations.startsAt, new Date(to)),
            // 고치는 중인 예약 자신은 제외.
            exceptId ? ne(reservations.id, exceptId) : undefined,
          ),
        )
    ).map((r) => ({ tableId: r.tableId!, startsAt: r.startsAt.toISOString() }));

  const labelOf = async (q: Database, tableId: string | null) => {
    // 테이블 없이 받은 예약은 이름이 없습니다.
    if (!tableId) return null;
    const [row] = await q.select({ label: cafeTables.label }).from(cafeTables).where(eq(cafeTables.id, tableId));
    return row?.label ?? null;
  };

  const tablesOf = async (q: Database, cafeId: string) =>
    // 매장의 모든 테이블.
    (await q.select().from(cafeTables).where(eq(cafeTables.cafeId, cafeId))).map(toCafeTable);

  // 폼의 테이블 선택(auto·none·테이블 id)을 그 시각·인원으로 확인해 배정할 테이블 id를 정합니다.
  // keep: 이미 배정된 테이블. 쓰지 않게 됐어도 그대로 두는 것은 허락합니다(지난 배정 유지).
  async function chooseTable(
    q: Database,
    cafeId: string,
    choice: string,
    startsAt: string,
    partySize: number,
    { exceptId, keep }: { exceptId?: string; keep?: string } = {},
  ): Promise<{ tableId: string | null } | ReservationError> {
    // '배정 안 함'이면 겹침 검사가 필요 없습니다.
    if (choice === "none") return { tableId: null };
    // 시작 시각 앞뒤로 2시간 안의 예약만 겹칠 수 있습니다.
    const around = seatingWindow(Date.parse(startsAt));
    // 테이블 목록과 이미 차지한 자리를 동시에 읽습니다.
    const [tables, taken] = await Promise.all([
      tablesOf(q, cafeId),
      takenBetween(q, cafeId, around.from, around.to, exceptId),
    ]);
    // 자동 배정: 가장 작은 빈 테이블을 고릅니다.
    if (choice === "auto") {
      const table = pickTable(tables, taken, startsAt, partySize);
      return table ? { tableId: table.id } : "no-table";
    }
    // 직접 고른 테이블이 이 매장에 있는지 확인.
    const table = tables.find((candidate) => candidate.id === choice);
    if (!table) return "table-not-found";
    // 이미 배정돼 있던 테이블은 쓰지 않게 됐어도 유지할 수 있게 active로 봅니다.
    const problem = seatProblem(table.id === keep ? { ...table, active: true } : table, taken, startsAt, partySize);
    if (problem === "inactive") return "table-not-found";
    if (problem === "too-small") return "table-too-small";
    if (problem === "taken") return "table-taken";
    return { tableId: table.id };
  }

  return {
    async listByDate(cafeId, date) {
      const rows = await withTable().where(onDay(cafeId, date)).orderBy(asc(reservations.startsAt));
      return rows.map(toListed);
    },

    async create(cafeId, input, now) {
      // 지난 시각으로는 등록할 수 없습니다.
      if (Date.parse(input.startsAt) < now.getTime()) return "past";
      // 테이블 배정과 저장을 한 트랜잭션으로 묶어 중복 배정을 막습니다.
      return db.transaction(async (tx) => {
        if (!(await lockOpenCafe(tx, cafeId))) return "closed-cafe" as const;
        const seat = await chooseTable(tx, cafeId, input.table, input.startsAt, input.partySize);
        // 문자열이면 배정 실패 이유라서 그대로 돌려줍니다.
        if (typeof seat === "string") return seat;
        const [row] = await tx
          .insert(reservations)
          .values({
            // 폼의 table 값은 저장 열이 아니라서 뺍니다.
            ...omit(input, "table"),
            id: newId("r"),
            cafeId,
            startsAt: new Date(input.startsAt),
            // 메모를 비우면 null로 저장.
            memo: input.memo ?? null,
            createdAt: now,
            tableId: seat.tableId,
            // 직원이 직접 등록한 예약입니다.
            source: "staff",
          })
          .returning();
        return toReservation(row, await labelOf(tx, seat.tableId));
      });
    },

    async update(cafeId, id, input, version, now) {
      return db.transaction(async (tx) => {
        // 같은 매장의 다른 변경과 겹치지 않게 매장 줄을 먼저 잠급니다.
        await lockCafe(tx, cafeId);
        const [row] = await tx.select().from(reservations).where(byId(cafeId, id));
        const current = row ? toReservation(row) : null;
        // 없는 예약이면 not-found.
        if (!current) return "not-found" as const;
        // 입장·취소·노쇼로 끝난 예약은 고칠 수 없습니다.
        if (!isOpen(current)) return "finished" as const;
        // 폼을 연 뒤 다른 직원이 고쳤으면 버전이 달라 거절합니다.
        if (current.version !== version) return "changed" as const;
        // 시각을 바꿀 때만 지난 시각인지 확인합니다.
        if (input.startsAt !== current.startsAt && Date.parse(input.startsAt) < now.getTime()) return "past" as const;
        const seat = await chooseTable(tx, cafeId, input.table, input.startsAt, input.partySize, {
          exceptId: id,
          keep: current.tableId,
        });
        if (typeof seat === "string") return seat;
        // 확정한 예약을 다시 가예약으로 되돌리지는 않습니다.
        const status = current.status === "confirmed" ? "confirmed" : input.status;
        const [updated] = await tx
          .update(reservations)
          .set({
            ...omit(input, "table"),
            startsAt: new Date(input.startsAt),
            memo: input.memo ?? null,
            status,
            tableId: seat.tableId,
            // 저장할 때마다 새 버전을 받습니다.
            version: nextVersion(),
          })
          // 읽은 버전과 같을 때만 갱신(낙관적 잠금).
          .where(and(byId(cafeId, id), eq(reservations.version, version)))
          .returning();
        // 0행이 갱신됐다면 그사이 누가 바꾼 것이므로 changed.
        return updated ? toReservation(updated, await labelOf(tx, seat.tableId)) : ("changed" as const);
      });
    },

    async setStatus(cafeId, id, status, now) {
      const current = await find(cafeId, id);
      // 없는 예약.
      if (!current) return "not-found";
      // 이미 끝난 예약.
      if (!isOpen(current)) return "finished";
      // 허용되지 않는 상태 전이(예: 확정 → 가예약).
      if (!canChangeReservation(current.status, status)) return "invalid-transition";
      // 노쇼는 예약 시각이 지난 뒤에만 처리할 수 있습니다.
      if (status === "no_show" && Date.parse(current.startsAt) > now.getTime()) return "too-early";
      const [row] = await db
        .update(reservations)
        .set({
          status,
          // 열려 있는 상태로 돌아가면 끝난 시각을 비웁니다.
          closedAt: OPEN_RESERVATION_STATUSES.includes(status) ? null : now,
          // 상태도 수정 폼이 고치는 값이라, 열려 있던 수정 폼이 이 변경을 덮지 않게 버전을 올립니다.
          version: nextVersion(),
        })
        // 읽은 상태·시각이 그대로일 때만 바꿉니다.
        .where(unchanged(current))
        .returning();
      return row ? toReservation(row) : "changed";
    },

    async findForKiosk(cafeId, last4, now) {
      const rows = await db
        .select()
        .from(reservations)
        .where(
          // 오늘 끝나지 않은 예약만.
          and(onDay(cafeId, toKstDate(now.getTime())), inArray(reservations.status, [...OPEN_RESERVATION_STATUSES])),
        )
        .orderBy(asc(reservations.startsAt));
      // 전화번호 뒷자리가 같은 예약만 남깁니다.
      return rows.map((r) => toReservation(r)).filter((r) => phoneLast4(r.phone) === last4);
    },

    async checkIn(cafeId, id, last4, now) {
      const current = await find(cafeId, id);
      // 도착은 예약한 날(한국 날짜) 당일에만 받습니다.
      if (!current || phoneLast4(current.phone) !== last4 || !isSameDay(current.startsAt, now, { in: inKst })) {
        return "not-found";
      }
      if (!isOpen(current)) return "finished";
      // 이미 도착을 알렸으면 그대로 돌려줍니다.
      if (current.arrivedAt) return current;
      // 그사이 입장·취소로 끝났으면 도착을 남기지 않습니다.
      const [row] = await db
        .update(reservations)
        .set({ arrivedAt: now })
        .where(and(byId(cafeId, id), inArray(reservations.status, [...OPEN_RESERVATION_STATUSES])))
        .returning();
      return row ? toReservation(row) : "finished";
    },

    async book(cafeId, input, now) {
      // 온라인으로 받는 최대 인원 초과.
      if (input.partySize > ONLINE_BOOKING.maxPartySize) return "too-many";
      // 받는 날짜·시각이 아니거나 너무 임박한 시각.
      if (!isBookableTime(input.startsAt, now)) return "outside-hours";
      return db.transaction(async (tx) => {
        if (!(await lockOpenCafe(tx, cafeId))) return "closed-cafe" as const;
        // 예약 시각이 속한 한국 날짜의 범위.
        const { from, to } = kstDayRange(toKstDate(Date.parse(input.startsAt)));
        // 같은 번호로 같은 날 이 매장에 끝나지 않은 예약이 있으면 받지 않습니다.
        const [same] = await tx
          .select()
          .from(reservations)
          .where(
            and(
              eq(reservations.cafeId, cafeId),
              eq(reservations.phone, input.phone),
              inArray(reservations.status, [...OPEN_RESERVATION_STATUSES]),
              gte(reservations.startsAt, new Date(from)),
              lt(reservations.startsAt, new Date(to)),
            ),
          );
        // 같은 번호의 열린 예약이 있는 경우.
        if (same) {
          // 다만 시각·인원까지 같으면, 응답을 받지 못한(시간 초과 등) 손님이 같은 내용을 다시 보낸 것으로 보고 그 예약을 돌려줍니다.
          const resent =
            same.source === "online" &&
            same.startsAt.toISOString() === input.startsAt &&
            same.partySize === input.partySize;
          return resent ? toReservation(same, await labelOf(tx, same.tableId)) : ("duplicate" as const);
        }
        // 빈 테이블을 자동으로 배정해 봅니다.
        const seat = await chooseTable(tx, cafeId, "auto", input.startsAt, input.partySize);
        // 빈 테이블이 없으면 full.
        if (typeof seat === "string") return "full" as const;
        const [row] = await tx
          .insert(reservations)
          .values({
            ...input,
            id: newId("r"),
            cafeId,
            startsAt: new Date(input.startsAt),
            memo: input.memo ?? null,
            // 빈 테이블을 배정해 두므로 바로 확정합니다. 변경·취소는 매장에 전화합니다.
            status: "confirmed",
            createdAt: now,
            tableId: seat.tableId,
            source: "online",
          })
          .returning();
        return toReservation(row, await labelOf(tx, seat.tableId));
      });
    },

    async availability(cafeId, date, partySize, now) {
      const [cafe] = await db
        .select()
        .from(cafes)
        .where(and(eq(cafes.id, cafeId), eq(cafes.status, "open")));
      if (!cafe) return null;
      // 받는 시각표를 ISO 시각으로 바꿉니다.
      const times = onlineBookingTimes().map((time) => ({ time, startsAt: kstStartsAt(date, time) }));
      // 첫 시각 앞 2시간부터 마지막 시각 뒤 2시간까지의 예약을 한 번에 읽습니다.
      const around = seatingWindow(Date.parse(times[0].startsAt), Date.parse(times[times.length - 1].startsAt));
      const [tables, taken] = await Promise.all([
        tablesOf(db, cafeId),
        takenBetween(db, cafeId, around.from, around.to),
      ]);
      return {
        cafe: toCafe(cafe),
        // 시각마다 받을 수 있는지 계산합니다.
        slots: times.map(({ time, startsAt }) => ({
          time,
          available:
            // 인원이 한도 이내인지.
            partySize <= ONLINE_BOOKING.maxPartySize &&
            // 지금 받는 시각인지(준비 시간 이후).
            isBookableTime(startsAt, now) &&
            // 앉을 빈 테이블이 있는지.
            pickTable(tables, taken, startsAt, partySize) !== null,
        })),
      };
    },
  };
}
