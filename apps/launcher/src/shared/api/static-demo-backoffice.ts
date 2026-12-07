// 정적 데모용 가짜 백오피스입니다. 서버가 없으므로 이 브라우저의 localStorage에 대기·예약 데이터를 두고,
// 진짜 키오스크 API와 같은 모양의 응답을 돌려줍니다(런처 코드는 어느 쪽인지 모름).
import type { KioskReservation, KioskWaitlistEntry } from "@avocado/domain/kiosk";

import { offlineCafeGames } from "./offline-games";

// 데모 매장
export const STATIC_DEMO_CAFE_ID = "c_gangnam";
// 저장소 열쇠, 30분이 지나면 처음 상태로 돌아갑니다.
const KEY = "avocado-kiosk-demo:state";
const RESET_MS = 30 * 60_000;
// 한국 시간 하루를 맞추려는 값들
const DAY_MS = 24 * 60 * 60_000;
const KST_OFFSET_MS = 9 * 60 * 60_000;

// 대기 한 건(전화번호는 전체를 들고 있지만 응답에는 가린 이름만 나감)
type Waiting = {
  id: string;
  number: number;
  name: string;
  phone: string;
  partySize: number;
  status: "waiting" | "called" | "seated" | "left";
};
// 예약 한 건
type Booked = {
  id: string;
  name: string;
  phone: string;
  startsAt: string;
  partySize: number;
  status: "pending" | "confirmed";
  arrived: boolean;
};
// 저장하는 상태: 만든 시각과 대기·예약 목록
export type StaticDemoState = { seededAt: number; waitlist: Waiting[]; reservations: Booked[] };
export type StaticDemoResponse = { status: number; body: unknown };

// 처음 상태를 만듭니다. 예약 시각은 지금 기준 몇 시간 뒤로 잡아 언제 열어도 "오늘 예약"으로 보이게 합니다.
export function seedState(now = Date.now()): StaticDemoState {
  // 오늘 한국 시간 0시
  const kstMidnight = Math.floor((now + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS;
  // 지금으로부터 hours시간 뒤 정각(밤 11시를 넘기지 않음)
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

// 키오스크 API 요청 하나를 처리합니다. 경로와 본문으로 진짜 API가 하는 일을 흉내 냅니다.
export function handleKioskRequest(state: StaticDemoState, path: string, body?: unknown): StaticDemoResponse {
  // 쿼리를 읽으려고 가짜 기준 주소를 붙입니다.
  const url = new URL(path, "http://demo.invalid");
  const phone4 = url.searchParams.get("phone4") ?? "";
  // 지금 기다리는 팀(대기 중·호출됨)
  const active = state.waitlist.filter((w) => w.status === "waiting" || w.status === "called");

  // 게임 목록은 함께 배포한 카탈로그
  if (url.pathname === "/games") return { status: 200, body: offlineCafeGames(STATIC_DEMO_CAFE_ID) };
  // 대기 현황(뒷자리를 주면 내 대기도 함께)
  if (url.pathname === "/waitlist" && body === undefined) {
    const mine = phone4 ? active.filter((w) => w.phone.endsWith(phone4)).map((w) => toEntry(w, active)) : [];
    return { status: 200, body: { waitingTeams: active.length, mine } };
  }
  // 대기 등록
  if (url.pathname === "/waitlist") return join(state, active, body);
  // 뒷자리로 예약 찾기
  if (url.pathname === "/reservations") {
    return {
      status: 200,
      body: { reservations: state.reservations.filter((r) => r.phone.endsWith(phone4)).map(toReservation) },
    };
  }
  // 도착 알림: 예약 번호와 뒷자리가 모두 맞아야 합니다.
  const checkIn = /^\/reservations\/([^/]+)\/check-in$/.exec(url.pathname);
  if (checkIn) {
    // 도착 알림 본문에서 뒷자리를 꺼냅니다.
    const given = isRecord(body) && typeof body.phone4 === "string" ? body.phone4 : "";
    // 예약 번호와 뒷자리가 모두 맞는 예약을 찾습니다.
    const found = state.reservations.find((r) => r.id === decodeURIComponent(checkIn[1]) && r.phone.endsWith(given));
    if (!found) return { status: 404, body: { message: "예약을 찾을 수 없습니다." } };
    // 도착했다고 표시합니다.
    found.arrived = true;
    return { status: 200, body: { reservation: toReservation(found) } };
  }
  return { status: 404, body: { message: "없는 경로입니다." } };
}

// 대기 등록. 진짜 서버와 같은 규칙(이름 1~20자, 휴대전화 형식, 인원 1~20, 같은 번호 중복 금지)으로 검사합니다.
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
  // 번호는 지금까지 가장 큰 번호 다음 값입니다.
  const number = Math.max(0, ...state.waitlist.map((w) => w.number)) + 1;
  const entry: Waiting = { id: `w_demo_${number}_${Date.now()}`, number, name, phone, partySize, status: "waiting" };
  state.waitlist.push(entry);
  return { status: 201, body: { entry: toEntry(entry, [...active, entry]) } };
}

// 대기 한 건 → 응답 모양. ahead는 나보다 번호가 앞선 대기 팀 수입니다.
function toEntry(w: Waiting, active: Waiting[]): KioskWaitlistEntry {
  // 앞에 기다리는 팀 수 = 나보다 번호가 작은 줄 선 팀.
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

// 예약 한 건 → 응답 모양
const toReservation = (r: Booked): KioskReservation => ({
  id: r.id,
  maskedName: maskName(r.name),
  startsAt: r.startsAt,
  partySize: r.partySize,
  status: r.status,
  arrived: r.arrived,
});

// 이름 가리기: 두 글자는 "김*", 세 글자 이상은 "김*수"처럼 가운데를 가립니다.
export function maskName(name: string) {
  const chars = [...name.trim()];
  if (chars.length <= 1) return chars.join("");
  if (chars.length === 2) return `${chars[0]}*`;
  return chars[0] + "*".repeat(chars.length - 2) + chars[chars.length - 1];
}

// 값이 객체인지(null 제외) 좁혀 주는 타입 가드
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

// 브라우저 저장소에서 상태를 읽어(없거나 30분이 지났으면 새로 만들어) 요청을 처리하고 다시 저장합니다.
export function staticDemoRequest(path: string, body?: unknown, now = Date.now()): StaticDemoResponse {
  let state: StaticDemoState | undefined;
  try {
    // 저장된 값은 믿지 않고 모양을 확인한 뒤 씁니다(외부 입력 검증). 깨졌으면 처음 상태로 돌아갑니다.
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    // 저장 형식이 맞고 30분이 지나지 않았을 때만 이전 상태를 이어 씁니다.
    if (isRecord(saved) && typeof saved.seededAt === "number" && now - saved.seededAt < RESET_MS) {
      state = saved as StaticDemoState;
    }
  } catch {
    state = undefined;
  }
  state ??= seedState(now);
  const response = handleKioskRequest(state, path, body);
  // 바뀐 상태를 저장해 다음 요청에서 이어 쓰게 합니다.
  localStorage.setItem(KEY, JSON.stringify(state));
  return response;
}
