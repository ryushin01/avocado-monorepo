import { afterEach, describe, expect, it } from "vitest";

import { clearSession, readSessionUserId, writeSession } from "./session";

describe("정적 데모 로그인 상태", () => {
  afterEach(() => localStorage.clear());

  it("저장한 직원 id를 12시간 동안 읽고, 지나거나 지우면 없다", () => {
    const now = Date.UTC(2026, 11, 6);
    writeSession("u_admin", now);
    expect(readSessionUserId(now + 11 * 3_600_000)).toBe("u_admin");
    expect(readSessionUserId(now + 12 * 3_600_000)).toBeUndefined();
    clearSession();
    expect(readSessionUserId(now)).toBeUndefined();
  });

  it("모양이 틀린 값은 로그인하지 않은 것으로 본다", () => {
    localStorage.setItem("avocado-admin-demo:session", "{");
    expect(readSessionUserId()).toBeUndefined();
    localStorage.setItem("avocado-admin-demo:session", JSON.stringify({ uid: 1, exp: "x" }));
    expect(readSessionUserId()).toBeUndefined();
    localStorage.setItem("avocado-admin-demo:session", "null");
    expect(readSessionUserId()).toBeUndefined();
  });
});
