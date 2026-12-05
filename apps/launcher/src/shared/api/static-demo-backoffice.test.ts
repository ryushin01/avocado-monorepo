import {
  KioskCafeGamesSchema,
  KioskCheckInResultSchema,
  KioskReservationLookupSchema,
  KioskWaitlistJoinResultSchema,
  KioskWaitlistStatusSchema,
} from "@avocado/domain/kiosk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { handleKioskRequest, maskName, seedState, staticDemoRequest } from "./static-demo-backoffice";

// 한국 시간 2026-12-06 14:20
const NOW = Date.parse("2026-12-06T14:20:00+09:00");

describe("정적 데모 가짜 백오피스(키오스크 API)", () => {
  // 테스트는 Node에서 돌아 브라우저 저장소를 메모리로 대신한다.
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("보유 게임은 카탈로그 스냅숏을 같은 모양으로 돌려준다", () => {
    const res = handleKioskRequest(seedState(NOW), "/games");
    expect(res.status).toBe(200);
    expect(KioskCafeGamesSchema.parse(res.body).cafe.id).toBe("c_gangnam");
  });

  it("대기를 등록하면 번호와 앞 팀 수를 주고, 뒷자리로 내 순서를 찾는다", () => {
    const state = seedState(NOW);
    const joined = handleKioskRequest(state, "/waitlist", { name: "김철수", phone: "010-1111-2222", partySize: 3 });
    expect(joined.status).toBe(201);
    expect(KioskWaitlistJoinResultSchema.parse(joined.body).entry).toMatchObject({
      number: 3,
      maskedName: "김*수",
      ahead: 2,
      status: "waiting",
    });
    const status = KioskWaitlistStatusSchema.parse(handleKioskRequest(state, "/waitlist?phone4=2222").body);
    expect(status.waitingTeams).toBe(3);
    expect(status.mine.map((m) => m.number)).toEqual([3]);
    expect(KioskWaitlistStatusSchema.parse(handleKioskRequest(state, "/waitlist").body).mine).toEqual([]);
  });

  it("입력 오류와 같은 번호의 중복 대기는 거절한다", () => {
    const state = seedState(NOW);
    const invalid = handleKioskRequest(state, "/waitlist", { name: "", phone: "02-123", partySize: 0 });
    expect(invalid.status).toBe(400);
    expect(Object.keys((invalid.body as { fieldErrors: object }).fieldErrors)).toEqual(["name", "phone", "partySize"]);
    expect(handleKioskRequest(state, "/waitlist", null).status).toBe(400);
    expect(handleKioskRequest(state, "/waitlist", { name: "강하은", phone: "01000004243", partySize: 2 }).status).toBe(
      409,
    );
  });

  it("오늘 예약을 뒷자리로 찾고 도착을 알린다", () => {
    const state = seedState(NOW);
    const found = KioskReservationLookupSchema.parse(handleKioskRequest(state, "/reservations?phone4=1234").body);
    expect(found.reservations).toHaveLength(1);
    const [reservation] = found.reservations;
    expect(reservation.startsAt).toBe("2026-12-06T06:00:00.000Z");
    expect(handleKioskRequest(state, `/reservations/${reservation.id}/check-in`, { phone4: "9999" }).status).toBe(404);
    const checkedIn = handleKioskRequest(state, `/reservations/${reservation.id}/check-in`, { phone4: "1234" });
    expect(KioskCheckInResultSchema.parse(checkedIn.body).reservation.arrived).toBe(true);
    expect(handleKioskRequest(state, "/unknown").status).toBe(404);
  });

  it("저장한 상태를 이어 쓰고, 30분이 지나면 처음 상태로 되돌린다", () => {
    staticDemoRequest("/waitlist", { name: "이영희", phone: "01033334444", partySize: 2 }, NOW);
    const later = (minutes: number) =>
      KioskWaitlistStatusSchema.parse(staticDemoRequest("/waitlist", undefined, NOW + minutes * 60_000).body);
    expect(later(29).waitingTeams).toBe(3);
    expect(later(31).waitingTeams).toBe(2);
    localStorage.setItem("avocado-kiosk-demo:state", "{");
    expect(later(32).waitingTeams).toBe(2);
  });

  it("이름은 키오스크 API처럼 가린다", () => {
    expect(maskName("남궁민수")).toBe("남**수");
    expect(maskName("김수")).toBe("김*");
    expect(maskName("A")).toBe("A");
  });
});
