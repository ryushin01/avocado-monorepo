// 정적 데모(Cloudflare Pages, 서버 없음)에서 백오피스 온라인 예약 API 대신 응답하는 브라우저 안 가짜 백오피스입니다.
// 같은 경로·응답 모양(@avocado/domain/booking)으로 돌려줘, 예약 화면과 응답 검증(booking.ts)은 평소와 같은 코드를 탑니다.
// 받은 예약은 이 브라우저 저장소에만 두고 30분이 지나면 지웁니다. 백오피스 데모와는 이어지지 않습니다.
import { STORES } from "@/shared/config";

const KEY = "avocado-web-demo:bookings";
const RESET_MS = 30 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const KST_OFFSET_MS = 9 * 60 * 60_000;
const MAX_PARTY = 8;
// 한 시각에 받는 예약 수(매장의 테이블 수 대신).
const TABLES_PER_SLOT = 3;
const TIMES = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];
const CAFE_IDS = ["c_gangnam", "c_hongdae", "c_pangyo", "c_daejeon", "c_busan"];

type Booking = {
  id: string;
  cafeId: string;
  date: string;
  time: string;
  partySize: number;
  phone: string;
  table: string;
};
export type DemoBookingState = { createdAt: number; bookings: Booking[] };
export type DemoResponse = { status: number; body: unknown };

const CAFES = STORES.map((store, i) => ({
  id: CAFE_IDS[i] ?? `c_store_${i}`,
  name: store.name,
  region: store.address.split(" ")[0],
  address: store.address,
  phone: store.phone,
}));

// 한국 날짜 YYYY-MM-DD.
const kstDate = (time: number) => new Date(time + KST_OFFSET_MS).toISOString().slice(0, 10);
// 한국 날짜·시각 → 그 순간.
const kstInstant = (date: string, time: string) => Date.parse(`${date}T${time}:00+09:00`);

// 온라인 예약 API 한 번을 처리합니다. state는 그 자리에서 바뀝니다.
export function handleBookingRequest(
  state: DemoBookingState,
  path: string,
  body: unknown,
  now = Date.now(),
): DemoResponse {
  const url = new URL(path, "http://demo.invalid");
  // 오늘부터 14일을 예약할 수 있습니다.
  const dates = Array.from({ length: 14 }, (_, i) => kstDate(now + i * DAY_MS));
  if (url.pathname === "/api/booking/options") {
    return { status: 200, body: { cafes: CAFES, dates, maxPartySize: MAX_PARTY } };
  }
  const match = /^\/api\/booking\/cafes\/([^/]+)\/(availability|reservations)$/.exec(url.pathname);
  const cafe = CAFES.find((c) => c.id === decodeURIComponent(match?.[1] ?? ""));
  if (!match || !cafe) return { status: 404, body: { code: "closed", message: "예약을 받지 않는 매장입니다." } };

  // 지난 시각이거나 테이블이 다 찼으면 마감입니다.
  const slotsFor = (date: string) =>
    TIMES.map((time) => ({
      time,
      available:
        kstInstant(date, time) > now &&
        state.bookings.filter((b) => b.cafeId === cafe.id && b.date === date && b.time === time).length <
          TABLES_PER_SLOT,
    }));

  if (match[2] === "availability") {
    const date = url.searchParams.get("date") ?? "";
    const partySize = Number(url.searchParams.get("partySize"));
    if (!dates.includes(date) || !Number.isInteger(partySize) || partySize < 1 || partySize > MAX_PARTY) {
      return { status: 400, body: { code: "invalid", message: "날짜와 인원을 다시 골라 주세요." } };
    }
    return { status: 200, body: { cafe: { id: cafe.id, name: cafe.name }, date, partySize, slots: slotsFor(date) } };
  }

  const input = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const text = (name: string) => (typeof input[name] === "string" ? String(input[name]).trim() : "");
  const date = text("date");
  const time = text("time");
  const phone = text("phone").replace(/\D/g, "");
  const partySize = typeof input.partySize === "number" ? input.partySize : Number.NaN;
  const fieldErrors: Record<string, string[]> = {};
  if (!dates.includes(date)) fieldErrors.date = ["날짜를 다시 골라 주세요."];
  if (!TIMES.includes(time)) fieldErrors.time = ["방문 시각을 골라 주세요."];
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > MAX_PARTY)
    fieldErrors.partySize = ["인원을 골라 주세요."];
  const nameLength = text("name").length;
  if (nameLength < 1 || nameLength > 20) fieldErrors.name = ["이름을 1~20자로 입력해 주세요."];
  if (!/^01[016789]\d{7,8}$/.test(phone)) fieldErrors.phone = ["휴대전화 번호를 입력해 주세요."];
  if (input.agreed !== true) fieldErrors.agreed = ["개인정보 수집·이용에 동의해 주세요."];
  if (Object.keys(fieldErrors).length > 0) {
    return { status: 400, body: { code: "invalid", message: "입력한 내용을 확인해 주세요.", fieldErrors } };
  }
  const result = (b: Booking) => ({
    reservation: {
      id: b.id,
      cafeName: cafe.name,
      startsAt: new Date(kstInstant(b.date, b.time)).toISOString(),
      partySize: b.partySize,
      table: b.table,
    },
  });
  // 응답을 받지 못해 다시 보낸 같은 예약은 이미 된 예약을 돌려줍니다(백오피스와 같은 규칙).
  const same = state.bookings.find(
    (b) => b.cafeId === cafe.id && b.date === date && b.time === time && b.partySize === partySize && b.phone === phone,
  );
  if (same) return { status: 200, body: result(same) };
  if (!slotsFor(date).find((s) => s.time === time)?.available) {
    return {
      status: 409,
      body: { code: "full", message: "그 시각에는 빈 테이블이 없습니다. 다른 시각을 골라 주세요." },
    };
  }
  const taken = state.bookings.filter((b) => b.cafeId === cafe.id && b.date === date && b.time === time).length;
  const booking: Booking = {
    id: `r_demo_${now}`,
    cafeId: cafe.id,
    date,
    time,
    partySize,
    phone,
    table: `T${taken + 1}`,
  };
  state.bookings.push(booking);
  return { status: 201, body: result(booking) };
}

// 브라우저 저장소의 예약을 읽어 처리하고 다시 씁니다. 30분이 지났거나 읽을 수 없으면 빈 상태로 시작합니다.
export function staticDemoBookingRequest(path: string, body?: unknown, now = Date.now()): DemoResponse {
  let state: DemoBookingState = { createdAt: now, bookings: [] };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof saved === "object" && saved !== null && "createdAt" in saved && "bookings" in saved) {
      const { createdAt, bookings } = saved;
      if (typeof createdAt === "number" && now - createdAt < RESET_MS && Array.isArray(bookings)) {
        state = { createdAt, bookings };
      }
    }
    // 읽을 수 없으면 빈 상태로 시작합니다.
  } catch {}
  const response = handleBookingRequest(state, path, body, now);
  localStorage.setItem(KEY, JSON.stringify(state));
  return response;
}
