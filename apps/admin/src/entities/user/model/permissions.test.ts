import { describe, expect, it } from "vitest";

import type { Cafe } from "@/entities/cafe/@x/user";

import { canManageCatalog, canManageInventory, resolveCafe, visibleCafes } from "./permissions";

const admin = { role: "admin" as const };
const staff = { role: "staff" as const, cafeId: "c_hongdae" };

const SEED_CAFES: Cafe[] = [
  {
    id: "c_gangnam",
    name: "강남점",
    region: "서울",
    address: "서울 강남구",
    phone: "02-0000-0001",
    openedAt: "2023-03-02",
    status: "open",
    version: 1,
  },
  {
    id: "c_hongdae",
    name: "홍대점",
    region: "서울",
    address: "서울 마포구",
    phone: "02-0000-0002",
    openedAt: "2023-07-15",
    status: "open",
    version: 1,
  },
  {
    id: "c_pangyo",
    name: "판교점",
    region: "경기",
    address: "경기 성남시 분당구",
    phone: "031-000-0003",
    openedAt: "2024-02-01",
    status: "open",
    version: 1,
  },
];

describe("permissions", () => {
  it("카탈로그는 관리자만 관리한다", () => {
    expect(canManageCatalog(admin)).toBe(true);
    expect(canManageCatalog(staff)).toBe(false);
  });

  it("재고는 관리자는 모든 매장, 스태프는 소속 매장만 관리한다", () => {
    expect(canManageInventory(admin, "c_gangnam")).toBe(true);
    expect(canManageInventory(staff, "c_hongdae")).toBe(true);
    expect(canManageInventory(staff, "c_gangnam")).toBe(false);
  });

  it("스태프는 소속 매장만 볼 수 있다", () => {
    expect(visibleCafes(admin, SEED_CAFES)).toHaveLength(SEED_CAFES.length);
    expect(visibleCafes(staff, SEED_CAFES).map((c) => c.id)).toEqual(["c_hongdae"]);
  });

  it("스태프가 다른 매장을 요청해도 소속 매장을 보여준다", () => {
    expect(resolveCafe(staff, SEED_CAFES, "c_gangnam")?.id).toBe("c_hongdae");
  });

  it("폐점한 매장은 보이지 않는다 (스태프의 소속 매장이 폐점하면 볼 매장이 없다)", () => {
    const cafes = SEED_CAFES.map((c) => (c.id === "c_hongdae" ? { ...c, status: "closed" as const } : c));
    expect(visibleCafes(admin, cafes).map((c) => c.id)).not.toContain("c_hongdae");
    expect(resolveCafe(admin, cafes, "c_hongdae")?.id).toBe("c_gangnam");
    expect(resolveCafe(staff, cafes)).toBeNull();
  });

  it("관리자는 요청한 매장, 잘못된 요청이면 첫 매장을 본다", () => {
    expect(resolveCafe(admin, SEED_CAFES, "c_pangyo")?.id).toBe("c_pangyo");
    expect(resolveCafe(admin, SEED_CAFES, "nope")?.id).toBe("c_gangnam");
    expect(resolveCafe(admin, SEED_CAFES)?.id).toBe("c_gangnam");
  });
});
