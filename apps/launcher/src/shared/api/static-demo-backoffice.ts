// 정적 데모(Cloudflare Pages, 서버 없음)에서 백오피스 키오스크 API 대신 응답하는 브라우저 안 가짜 백오피스.
// 같은 경로·응답 모양(@avocado/domain/kiosk)으로 돌려줘, 화면과 응답 검증(backoffice.ts)은 평소와 같은 코드를 탄다.
// 데이터는 이 브라우저 저장소에만 두고 30분이 지나면 처음 상태로 되돌린다. 백오피스 데모와는 이어지지 않는다.
import type { KioskReservation, KioskWaitlistEntry } from "@avocado/domain/kiosk";

import { offlineCafeGames } from "./offline-games";

export const STATIC_DEMO_CAFE_ID = "c_gangnam";
const KEY = "avocado-kiosk-demo:state";
const RESET_MS = 30 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const KST_OFFSET_MS = 9 * 60 * 60_000;

type Waiting = {
  id: string;
  number: number;
  name: string;
  phone: string;
  partySize: number;
  status: "waiting" | "called" | "seated" | "left";
};
type Booked = {
  id: string;
  name: string;
  phone: string;
  startsAt: string;
  partySize: number;
  status: "pending" | "confirmed";
  arrived: boolean;
};
export type StaticDemoState = { seededAt: number; waitlist: Waiting[]; reservations: Booked[] };
export type StaticDemoResponse = { status: number; body: unknown };

/** 처음 상태: 줄에 선 두 팀과, 오늘 남은 예약 두 건(전화번호 뒷자리 1234·5678) */
export function seedState(now = Date.now()): StaticDemoState {
  const kstMidnight = Math.floor((now + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS;
  // 지금부터 1·3시간 뒤 정각(오늘 안)에 예약을 둔다.
  const at = (hours: number) => {
    const hour = Math.min(Math.floor((now - kstMidnight) / 3_600_000) + hours, 23);
    return new Date(kstMidnight + hour * 3_600_000).toISOString();
  };
  return {
    seededAt: now,
    waitlist: [
      { id: "w_demo_1", number: 1, name: "강하은", phone: "01000004243", partySize: 2, status: "called" },
      { id: "w_demo_2", number: 2, name: "오서윤", phone: "01000007552", partySize: 3, status: "waiting" },
    ],
    reservations: [
      {
        id: "r_demo_1",
        name: "김민수",
        phone: "01012341234",
        startsAt: at(1),
        partySize: 4,
        status: "confirmed",
        arrived: false,
      },
      {
        id: "r_demo_2",
        name: "이지은",
        phone: "01056785678",
        startsAt: at(3),
        partySize: 2,
        status: "pending",
        arrived: false,
      },
    ],
  };
}

/** 키오스크 API 한 번을 처리한다. state는 그 자리에서 바뀐다. */
export function handleKioskRequest(state: StaticDemoState, path: string, body?: unknown): StaticDemoResponse {
  const url = new URL(path, "http://demo.invalid");
  const phone4 = url.searchParams.get("phone4") ?? "";
  const active = state.waitlist.filter((w) => w.status === "waiting" || w.status === "called");

  if (url.pathname === "/games") return { status: 200, body: offlineCafeGames(STATIC_DEMO_CAFE_ID) };
  if (url.pathname === "/waitlist" && body === undefined) {
    const mine = phone4 ? active.filter((w) => w.phone.endsWith(phone4)).map((w) => toEntry(w, active)) : [];
    return { status: 200, body: { waitingTeams: active.length, mine } };
  }
  if (url.pathname === "/waitlist") return join(state, active, body);
  if (url.pathname === "/reservations") {
    return {
      status: 200,
      body: { reservations: state.reservations.filter((r) => r.phone.endsWith(phone4)).map(toReservation) },
    };
  }
  const checkIn = /^\/reservations\/([^/]+)\/check-in$/.exec(url.pathname);
  if (checkIn) {
    const given = isRecord(body) && typeof body.phone4 === "string" ? body.phone4 : "";
    const found = state.reservations.find((r) => r.id === decodeURIComponent(checkIn[1]) && r.phone.endsWith(given));
    if (!found) return { status: 404, body: { message: "예약을 찾을 수 없습니다." } };
    found.arrived = true;
    return { status: 200, body: { reservation: toReservation(found) } };
  }
  return { status: 404, body: { message: "없는 경로입니다." } };
}

function join(state: StaticDemoState, active: Waiting[], body: unknown): StaticDemoResponse {
  const input = isRecord(body) ? body : {};
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.replace(/\D/g, "") : "";
  const partySize = typeof input.partySize === "number" ? input.partySize : Number.NaN;
  const fieldErrors: Record<string, string[]> = {};
  if (name.length < 1 || name.length > 20) fieldErrors.name = ["이름을 1~20자로 입력해주세요."];
  if (!/^01[016789]\d{7,8}$/.test(phone)) fieldErrors.phone = ["휴대전화 번호를 입력해주세요."];
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) fieldErrors.partySize = ["인원은 1~20명입니다."];
  if (Object.keys(fieldErrors).length > 0)
    return { status: 400, body: { message: "입력을 확인해주세요.", fieldErrors } };
  if (active.some((w) => w.phone === phone)) {
    return { status: 409, body: { message: "같은 전화번호로 이미 대기 중입니다." } };
  }
  const number = Math.max(0, ...state.waitlist.map((w) => w.number)) + 1;
  const entry: Waiting = { id: `w_demo_${number}_${Date.now()}`, number, name, phone, partySize, status: "waiting" };
  state.waitlist.push(entry);
  return { status: 201, body: { entry: toEntry(entry, [...active, entry]) } };
}

function toEntry(w: Waiting, active: Waiting[]): KioskWaitlistEntry {
  const ahead = active.filter((other) => other.number < w.number).length;
  return {
    id: w.id,
    number: w.number,
    maskedName: maskName(w.name),
    partySize: w.partySize,
    status: w.status === "called" ? "called" : "waiting",
    ahead,
  };
}

const toReservation = (r: Booked): KioskReservation => ({
  id: r.id,
  maskedName: maskName(r.name),
  startsAt: r.startsAt,
  partySize: r.partySize,
  status: r.status,
  arrived: r.arrived,
});

/** 김철수 → 김*수, 김수 → 김* (백오피스 키오스크 API와 같은 가리기) */
export function maskName(name: string) {
  const chars = [...name.trim()];
  if (chars.length <= 1) return chars.join("");
  if (chars.length === 2) return `${chars[0]}*`;
  return chars[0] + "*".repeat(chars.length - 2) + chars[chars.length - 1];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** 브라우저 저장소의 상태를 읽어 처리하고 다시 쓴다. 30분이 지났거나 읽을 수 없으면 처음 상태로 시작한다. */
export function staticDemoRequest(path: string, body?: unknown, now = Date.now()): StaticDemoResponse {
  let state: StaticDemoState | undefined;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (isRecord(saved) && typeof saved.seededAt === "number" && now - saved.seededAt < RESET_MS) {
      state = saved as StaticDemoState;
    }
  } catch {
    state = undefined;
  }
  state ??= seedState(now);
  const response = handleKioskRequest(state, path, body);
  localStorage.setItem(KEY, JSON.stringify(state));
  return response;
}
