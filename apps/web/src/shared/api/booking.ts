import "server-only";

import { createHmac } from "node:crypto";

import {
  BookingAvailabilitySchema,
  type BookingError,
  BookingErrorSchema,
  BookingOptionsSchema,
  type BookingRequest,
  BookingResultSchema,
} from "@avocado/domain/booking";
import { logError } from "@avocado/logger";
import { headers } from "next/headers";
import { connection } from "next/server";
import superagent from "superagent";
import type { ZodType } from "zod";

import { isStaticDemo } from "@/shared/config";

import { staticDemoBookingRequest } from "./static-demo-booking";

// 온라인 예약을 받는 백오피스와 예약 API 토큰(백오피스의 BOOKING_API_TOKEN과 같은 값).
// 개발 중에는 로컬 백오피스를 쓰고, 운영에서는 둘 다 있어야 예약을 엽니다. 없으면 예약 화면이 전화 예약을 안내합니다.
// 토큰은 서버에만 있습니다. 브라우저는 이 사이트의 서버 액션만 부르고 백오피스 주소를 모릅니다.
const production = process.env.NODE_ENV === "production";

export const BOOKING_CONFIG = {
  backofficeUrl: process.env.BACKOFFICE_URL || (production ? "" : "http://localhost:3000"),
  apiToken: process.env.BOOKING_API_TOKEN ?? "",
};

// 운영에서 빠진 설정의 환경 변수 이름. 개발 중에는 늘 빈 배열입니다.
export function missingBookingConfig(): string[] {
  if (!production) return [];
  const { backofficeUrl, apiToken } = BOOKING_CONFIG;
  return [
    ["BACKOFFICE_URL", backofficeUrl],
    ["BOOKING_API_TOKEN", apiToken],
  ].flatMap(([name, value]) => (value ? [] : [name]));
}

// - off: 온라인 예약을 열지 않음(설정이 없거나 백오피스가 받지 않음)
// - rejected: 손님이 고칠 수 있는 거절(입력 오류·빈자리 없음·중복 등, error에 문구와 칸)
// - unreachable: 연결 실패·서버 오류·토큰 오류·약속과 다른 응답
export type BookingApiResult<T> =
  { ok: true; data: T } | { ok: false; reason: "off" | "rejected" | "unreachable"; error?: BookingError };

// 방문자 키: 접속 주소(x-forwarded-for의 첫 값)의 HMAC. 백오피스가 방문자마다 요청 수를 셀 때만 쓰며, 원래 주소는 보내지 않습니다.
export function visitorKey(forwardedFor: string | null): string {
  const address = forwardedFor?.split(",")[0]?.trim() || "unknown";
  return createHmac("sha256", BOOKING_CONFIG.apiToken || "dev")
    .update(address)
    .digest("hex")
    .slice(0, 32);
}

// 버퍼로 받은 본문을 JSON으로 읽습니다. 비었거나 JSON이 아니면 undefined(뒤의 zod 검증이 걸러 냄).
function readJson(body: unknown): unknown {
  if (!Buffer.isBuffer(body)) return undefined;
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    return undefined;
  }
}

async function call<T>(
  path: string,
  schema: ZodType<T>,
  init?: { method: "POST"; body: unknown },
): Promise<BookingApiResult<T>> {
  // 요청 시점에만 부릅니다. 빌드(프리렌더링) 중에 부르면 그 결과가 정적 화면에 굳습니다.
  await connection();
  // 정적 데모(서버 없음)는 브라우저 안 가짜 백오피스가 같은 모양으로 응답합니다.
  if (isStaticDemo()) return readDemoResponse(staticDemoBookingRequest(path, init?.body), schema);
  if (missingBookingConfig().length > 0) return { ok: false, reason: "off" };
  const { backofficeUrl, apiToken } = BOOKING_CONFIG;
  let url: URL | undefined;
  // 주소 형식이 아닌 BACKOFFICE_URL(예: https:// 빠짐)도 연결 문제로 안내하고 기록합니다.
  try {
    url = new URL(path, backofficeUrl);
    // SuperAgent(Node http)는 Next.js의 fetch 캐시를 거치지 않으므로 cache: "no-store"와 같게 매번 새로 읽습니다.
    // .ok(() => true): 4xx·5xx도 예외 대신 응답으로 받아 아래에서 상태별로 나눕니다.
    // .responseType: 본문을 버퍼로 받아, 모양이 틀린 JSON도 예외 대신 아래 검증에서 걸러지게 합니다.
    const req = superagent(init?.method ?? "GET", url.href)
      .timeout(5000)
      .ok(() => true)
      .responseType("arraybuffer")
      .set("x-booking-client", visitorKey((await headers()).get("x-forwarded-for")));
    if (apiToken) req.set("authorization", `Bearer ${apiToken}`);
    if (init) req.set("content-type", "application/json").send(JSON.stringify(init.body));
    const res = await req;
    const body = readJson(res.body);
    if (res.ok) {
      const parsed = schema.safeParse(body);
      if (parsed.success) return { ok: true, data: parsed.data };
      // 두 앱은 따로 배포되므로 응답이 약속과 다를 수 있습니다. 화면이 깨지는 대신 연결 문제로 안내합니다.
      logError("web", "booking_invalid_response", { path: url.pathname, issues: parsed.error.issues.length });
      return { ok: false, reason: "unreachable" };
    }
    const errorBody = BookingErrorSchema.safeParse(body);
    const error = errorBody.success ? errorBody.data : undefined;
    // 백오피스가 온라인 예약을 받지 않는 상태(토큰 미설정).
    if (res.status === 503 && error?.code === "unavailable") return { ok: false, reason: "off", error };
    // 4xx는 손님이 고칠 수 있는 거절입니다(401·403은 제외).
    if (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 403) {
      return { ok: false, reason: "rejected", error };
    }
    // 토큰이 다르거나 백오피스가 고장 난 경우입니다. 손님이 고칠 수 없으므로 원인은 로그로 남깁니다.
    logError("web", "booking_error", { path: url.pathname, status: res.status });
    return { ok: false, reason: "unreachable", error };
  } catch (cause) {
    // 연결 실패·시간 초과·주소 형식 오류. (Next.js fetch가 프리렌더링 끝에 요청을 끊던 일은 SuperAgent에서 생기지 않고,
    // 위 connection()이 프리렌더링 중에는 여기까지 오지 않게 합니다.)
    logError("web", "booking_unreachable", { path: url?.pathname ?? path, error: cause });
    return { ok: false, reason: "unreachable" };
  }
}

// 정적 데모의 응답을 평소와 같은 규칙(스키마 검증·거절 구분)으로 읽습니다.
function readDemoResponse<T>(res: { status: number; body: unknown }, schema: ZodType<T>): BookingApiResult<T> {
  if (res.status < 300) {
    const parsed = schema.safeParse(res.body);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: "unreachable" };
  }
  const errorBody = BookingErrorSchema.safeParse(res.body);
  return { ok: false, reason: "rejected", error: errorBody.success ? errorBody.data : undefined };
}

// 예약 화면의 선택지: 받는 매장, 날짜, 최대 인원.
const cafePath = (cafeId: string) => `/api/booking/cafes/${encodeURIComponent(cafeId)}`;

// 그날 받는 시각마다 일행이 앉을 빈 테이블이 있는지.
export const fetchBookingOptions = () => call("/api/booking/options", BookingOptionsSchema);

export const fetchBookingAvailability = (cafeId: string, date: string, partySize: number) =>
  call(
    `${cafePath(cafeId)}/availability?${new URLSearchParams({ date, partySize: String(partySize) })}`,
    BookingAvailabilitySchema,
  );

// 예약 등록. 빈 테이블을 자동으로 배정해 확정합니다.
export const submitBooking = (cafeId: string, request: BookingRequest) =>
  call(`${cafePath(cafeId)}/reservations`, BookingResultSchema, { method: "POST", body: request });
