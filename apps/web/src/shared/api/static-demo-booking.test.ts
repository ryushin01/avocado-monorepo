import { BookingAvailabilitySchema, BookingOptionsSchema, BookingResultSchema } from "@avocado/domain/booking";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { handleBookingRequest, staticDemoBookingRequest, type DemoBookingState } from "./static-demo-booking";

// 한국 시간 2026-12-06 14:20
const NOW = Date.parse("2026-12-06T14:20:00+09:00");
const fresh = (): DemoBookingState => ({ createdAt: NOW, bookings: [] });
const request = {
  date: "2026-12-07",
  time: "15:00",
  partySize: 2,
  name: "김손님",
  phone: "010-1234-5678",
  agreed: true,
};
const book = (state: DemoBookingState, body: unknown = request) =>
  handleBookingRequest(state, "/api/booking/cafes/c_gangnam/reservations", body, NOW);

describe("정적 데모 가짜 백오피스(온라인 예약 API)", () => {
  // 테스트는 Node에서 돌아 브라우저 저장소를 메모리로 대신한다.
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("선택지는 다섯 매장과 오늘부터 14일", () => {
    const options = BookingOptionsSchema.parse(
      handleBookingRequest(fresh(), "/api/booking/options", undefined, NOW).body,
    );
    expect(options.cafes.map((c) => c.id)).toEqual(["c_gangnam", "c_hongdae", "c_pangyo", "c_daejeon", "c_busan"]);
    expect(options.dates).toHaveLength(14);
    expect(options.dates[0]).toBe("2026-12-06");
  });

  it("오늘 지난 시각은 막고, 예약을 받으면 테이블을 배정한다", () => {
    const state = fresh();
    const today = BookingAvailabilitySchema.parse(
      handleBookingRequest(
        state,
        "/api/booking/cafes/c_gangnam/availability?date=2026-12-06&partySize=2",
        undefined,
        NOW,
      ).body,
    );
    expect(today.slots.filter((s) => s.available).map((s) => s.time)).toEqual([
      "15:00",
      "16:00",
      "17:00",
      "18:00",
      "19:00",
      "20:00",
      "21:00",
    ]);
    const booked = book(state);
    expect(booked.status).toBe(201);
    expect(BookingResultSchema.parse(booked.body).reservation).toMatchObject({
      cafeName: "강남점",
      startsAt: "2026-12-07T06:00:00.000Z",
      table: "T1",
    });
    // 응답을 못 받아 같은 내용으로 다시 보내면 이미 된 예약을 돌려준다.
    expect(book(state)).toEqual({ status: 200, body: booked.body });
  });

  it("세 팀이 찬 시각은 full로 거절하고 빈 시각에서 뺀다", () => {
    const state = fresh();
    for (const phone of ["01011110000", "01022220000", "01033330000"]) book(state, { ...request, phone });
    const full = book(state, { ...request, phone: "01044440000" });
    expect(full).toMatchObject({ status: 409, body: { code: "full" } });
    const slots = BookingAvailabilitySchema.parse(
      handleBookingRequest(
        state,
        "/api/booking/cafes/c_gangnam/availability?date=2026-12-07&partySize=2",
        undefined,
        NOW,
      ).body,
    ).slots;
    expect(slots.find((s) => s.time === "15:00")?.available).toBe(false);
  });

  it("입력 오류는 칸별로, 없는 매장·잘못된 조회는 거절한다", () => {
    const invalid = book(fresh(), {
      date: "2027-01-30",
      time: "09:00",
      partySize: 9,
      name: "",
      phone: "02",
      agreed: false,
    });
    expect(invalid.status).toBe(400);
    expect(Object.keys((invalid.body as { fieldErrors: object }).fieldErrors)).toEqual([
      "date",
      "time",
      "partySize",
      "name",
      "phone",
      "agreed",
    ]);
    expect(book(fresh(), null).status).toBe(400);
    expect(handleBookingRequest(fresh(), "/api/booking/cafes/c_none/availability", undefined, NOW).status).toBe(404);
    expect(
      handleBookingRequest(
        fresh(),
        "/api/booking/cafes/c_gangnam/availability?date=2026-12-07&partySize=0",
        undefined,
        NOW,
      ).status,
    ).toBe(400);
  });

  it("받은 예약은 브라우저에 남고 30분이 지나면 지운다", () => {
    const path = "/api/booking/cafes/c_gangnam/reservations";
    for (const phone of ["01011110000", "01022220000", "01033330000"]) {
      staticDemoBookingRequest(path, { ...request, phone }, NOW);
    }
    expect(staticDemoBookingRequest(path, { ...request, phone: "01044440000" }, NOW + 29 * 60_000).status).toBe(409);
    expect(staticDemoBookingRequest(path, { ...request, phone: "01044440000" }, NOW + 31 * 60_000).status).toBe(201);
    localStorage.setItem("avocado-web-demo:bookings", "{");
    expect(staticDemoBookingRequest("/api/booking/options", undefined, NOW).status).toBe(200);
  });
});
