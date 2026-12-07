// 서버에서만 쓰는 백오피스 호출입니다(키오스크 토큰이 브라우저로 새지 않게 server-only).
import "server-only";

import { logError } from "@avocado/logger";
import {
  type KioskApiError,
  KioskApiErrorSchema,
  type KioskCafeGames,
  KioskCafeGamesSchema,
  KioskCheckInResultSchema,
  KioskReservationLookupSchema,
  KioskWaitlistJoinResultSchema,
  KioskWaitlistStatusSchema,
} from "@avocado/domain/kiosk";
import { connection } from "next/server";
import superagent from "superagent";
import type { ZodType } from "zod";

import { isDemoMode, isStaticDemo } from "@/shared/config";

import { LAUNCHER_CONFIG, missingLauncherConfig } from "./config";
import { offlineCafeGames } from "./offline-games";
import { staticDemoRequest } from "./static-demo-backoffice";

// 운영 빌드인지
const production = process.env.NODE_ENV === "production";

// 호출 결과: 성공(데이터) 또는 실패(원인 + 백오피스가 준 오류 내용). 원인은 화면 문구를 고르는 데 씁니다.
export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; reason: "not-found" | "unreachable" | "rejected"; error?: KioskApiError };

// 응답 본문(바이트)을 JSON으로 읽습니다. 읽을 수 없으면 undefined입니다.
// 본문이 JSON이 아니거나 비었으면 undefined로 돌려 뒤의 스키마 검사가 걸러 내게 합니다.
function readJson(body: unknown): unknown {
  if (!Buffer.isBuffer(body)) return undefined;
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    return undefined;
  }
}

// 백오피스 키오스크 API 호출 하나. 응답은 zod 스키마로 검사한 뒤에만 돌려줍니다(외부 입력 검증).
async function call<T>(
  path: string,
  schema: ZodType<T>,
  init?: { method: "POST"; body: unknown },
): Promise<ApiResult<T>> {
  // 요청 때마다 읽어야 하므로 빌드 중에 굳지 않도록 요청이 올 때까지 기다립니다(그러지 않으면 "연결 실패"가 정적 화면에 굳음).
  await connection();
  // 정적 데모는 서버 대신 브라우저 안 가짜 백오피스가 답합니다.
  if (isStaticDemo()) return readResponse(staticDemoRequest(path, init?.body), schema, path);
  // 운영에서 설정이 빠졌으면 로그만 남기고 연결 실패로 처리합니다.
  const missing = missingLauncherConfig();
  if (missing.length > 0) {
    logError("launcher", "launcher_config_missing", { missing });
    return { ok: false, reason: "unreachable" };
  }
  // 주소·매장·토큰으로 요청 주소를 만듭니다. cafeId는 주소에 안전하게 넣도록 인코딩합니다.
  const { backofficeUrl, cafeId, apiToken } = LAUNCHER_CONFIG;
  const url = new URL(`/api/kiosk/cafes/${encodeURIComponent(cafeId)}${path}`, backofficeUrl);
  try {
    // superagent: 시간 제한(운영 5초, 데모 15초), 상태 코드와 관계없이 응답을 받고, 본문은 바이트로 받습니다.
    const req = superagent(init?.method ?? "GET", url.href)
      .timeout(isDemoMode() ? 15_000 : 5000)
      .ok(() => true)
      .responseType("arraybuffer");
    // 토큰이 있으면 Bearer 인증 헤더로 보냅니다.
    if (apiToken) req.set("authorization", `Bearer ${apiToken}`);
    if (init) req.set("content-type", "application/json").send(JSON.stringify(init.body));
    const res = await req;
    // 성공 응답은 스키마로 검사합니다. 모양이 다르면 연결 실패로 보고 개수만 로그에 남깁니다(값은 남기지 않음).
    if (res.ok) {
      const parsed = schema.safeParse(readJson(res.body));
      if (parsed.success) return { ok: true, data: parsed.data };
      logError("launcher", "backoffice_invalid_response", { path: url.pathname, issues: parsed.error.issues.length });
      return { ok: false, reason: "unreachable" };
    }
    // 실패 응답: 백오피스가 준 오류 내용을 읽어 둡니다.
    const errorBody = KioskApiErrorSchema.safeParse(readJson(res.body));
    const error: KioskApiError | undefined = errorBody.success ? errorBody.data : undefined;
    // 404는 매장 없음, 401·403을 뺀 나머지 4xx는 입력 거절, 그 밖(인증 실패·5xx)은 연결 문제로 봅니다.
    if (res.status === 404) return { ok: false, reason: "not-found", error };
    if (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 403) {
      return { ok: false, reason: "rejected", error };
    }
    // 서버 오류는 상태 코드만 로그에 남깁니다.
    logError("launcher", "backoffice_error", { path: url.pathname, status: res.status });
    return { ok: false, reason: "unreachable", error };
    // 시간 초과·연결 거부 등. 쿼리 문자열 없이 경로만 남깁니다.
  } catch (cause) {
    logError("launcher", "backoffice_unreachable", { path: url.pathname, error: cause });
    return { ok: false, reason: "unreachable" };
  }
}

// 정적 데모의 가짜 응답을 같은 방식으로 검사해 돌려줍니다.
function readResponse<T>(res: { status: number; body: unknown }, schema: ZodType<T>, path: string): ApiResult<T> {
  // 정적 데모의 가짜 응답도 같은 스키마로 검사합니다.
  if (res.status < 300) {
    const parsed = schema.safeParse(res.body);
    if (parsed.success) return { ok: true, data: parsed.data };
    logError("launcher", "backoffice_invalid_response", { path, issues: parsed.error.issues.length });
    return { ok: false, reason: "unreachable" };
  }
  const errorBody = KioskApiErrorSchema.safeParse(res.body);
  const error = errorBody.success ? errorBody.data : undefined;
  return { ok: false, reason: res.status === 404 ? "not-found" : "rejected", error };
}

// 게임 목록
export const fetchCafeGames = () => call("/games", KioskCafeGamesSchema);

// 스냅숏(함께 배포한 카탈로그)을 보여도 되는 때: 공개 데모이거나 개발 중일 때. 운영에서는 거짓 목록을 보이지 않습니다.
const snapshotAllowed = () => isDemoMode() || !production;

// 게임 목록을 읽되, 연결이 안 되면(그리고 허용될 때) 저장해 둔 목록으로 대신하고 offline 표시를 붙입니다.
export async function fetchCafeGamesOrSnapshot(): Promise<
  { ok: true; data: KioskCafeGames; offline: boolean } | Extract<ApiResult<KioskCafeGames>, { ok: false }>
> {
  const result = await fetchCafeGames();
  // 연결되면 실제 목록을 씁니다.
  if (result.ok) return { ...result, offline: false };
  // 연결이 끊겼고 스냅샷을 쓸 수 있는 환경이 아니면 오류를 그대로 돌려줍니다.
  if (result.reason !== "unreachable" || !snapshotAllowed()) return result;
  // 연결이 끊기면 함께 배포한 카탈로그를 '오프라인 목록'으로 대신 보여 줍니다.
  return { ok: true, data: offlineCafeGames(LAUNCHER_CONFIG.cafeId), offline: true };
}

// 전화번호 뒷자리로 오늘 예약 찾기. 뒷자리는 주소에 안전하게 인코딩합니다.
export const lookupReservations = (phone4: string) =>
  call(`/reservations?phone4=${encodeURIComponent(phone4)}`, KioskReservationLookupSchema);

// 도착 알림(POST)
export const checkInReservation = (id: string, phone4: string) =>
  call(`/reservations/${encodeURIComponent(id)}/check-in`, KioskCheckInResultSchema, {
    method: "POST",
    body: { phone4 },
  });

// 대기 현황. 뒷자리를 주면 내 대기도 함께 옵니다.
export const fetchWaitlist = (phone4?: string) =>
  call(phone4 ? `/waitlist?phone4=${encodeURIComponent(phone4)}` : "/waitlist", KioskWaitlistStatusSchema);

// 대기 등록(POST)
export const joinWaitlist = (input: { name: string; phone: string; partySize: number }) =>
  call("/waitlist", KioskWaitlistJoinResultSchema, { method: "POST", body: input });
