import { describe, expect, it } from "vitest";

import { SEED_CAFES } from "@/server/cafes/seed";
import { createSeedTables } from "@/server/cafes/seed-tables";

import { createSeedReservations } from "./seed";

// 시드 예약은 오늘 13·15·17·19·20시와 내일 14·18시(한국 시간)다. 시각을 고정해 지난 예약·앞으로의 예약을 모두 본다.
const morning = new Date("2026-12-04T00:00:00Z"); // 한국 시간 09:00 — 오늘 예약이 아직 하나도 지나지 않음
const night = new Date("2026-12-04T13:00:00Z"); // 한국 시간 22:00 — 오늘 예약이 모두 지남

const openCafes = SEED_CAFES.filter((cafe) => cafe.status === "open");
const tables = createSeedTables(SEED_CAFES);

describe("시드 예약", () => {
  it("아침에는 모든 예약이 확정 또는 가예약이고 아직 닫히지 않는다", () => {
    const list = createSeedReservations(SEED_CAFES, morning, tables);

    expect(list).toHaveLength(openCafes.length * 7);
    expect(list.every((r) => r.status === "confirmed" || r.status === "pending")).toBe(true);
    expect(list.every((r) => r.closedAt === undefined)).toBe(true);
    expect(list.some((r) => r.source === "online")).toBe(true);
  });

  it("밤에는 오늘 지난 예약이 입장 또는 노쇼로 닫히고, 노쇼에는 테이블을 배정하지 않는다", () => {
    const list = createSeedReservations(SEED_CAFES, night, tables);
    const past = list.filter((r) => new Date(r.startsAt).getTime() < night.getTime());

    expect(past).toHaveLength(openCafes.length * 5);
    expect(past.every((r) => r.status === "seated" || r.status === "no_show")).toBe(true);
    expect(past.every((r) => r.closedAt !== undefined && r.source === "staff")).toBe(true);
    expect(past.some((r) => r.status === "seated")).toBe(true);
    const noShows = past.filter((r) => r.status === "no_show");
    expect(noShows.length).toBeGreaterThan(0);
    expect(noShows.every((r) => r.tableId === undefined)).toBe(true);
  });

  it("같은 시각이면 매번 같은 예약을 만든다", () => {
    expect(createSeedReservations(SEED_CAFES, night, tables)).toEqual(
      createSeedReservations(SEED_CAFES, night, tables),
    );
  });
});
