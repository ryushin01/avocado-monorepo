import { afterEach, describe, expect, it } from "vitest";

import { createUserRepository } from "@/server/users/repository";
import { SEED_USERS } from "@/server/auth/mock-users";

import { isSeedExpired, openStaticDemoDb } from "./db";

describe("정적 데모 브라우저 DB", () => {
  afterEach(() => localStorage.clear());

  it("마이그레이션과 개발용 시드를 넣어 연다", async () => {
    const db = await openStaticDemoDb("memory://");
    const user = await createUserRepository(db).get(SEED_USERS[0].id);
    expect(user?.email).toBe(SEED_USERS[0].email);
    expect(isSeedExpired(localStorage.getItem("avocado-admin-demo:seeded-at"))).toBe(false);
  });

  it("시드를 넣은 지 30분이 지났거나 기록이 없으면 되돌릴 때다", () => {
    const now = Date.UTC(2026, 11, 6, 3);
    expect(isSeedExpired(null, now)).toBe(true);
    expect(isSeedExpired("abc", now)).toBe(true);
    expect(isSeedExpired(String(now - 29 * 60_000), now)).toBe(false);
    expect(isSeedExpired(String(now - 30 * 60_000), now)).toBe(true);
  });
});
