// 매장 키오스크(런처)와 백오피스 키오스크 API가 주고받는 데이터 모양입니다.
// 런처는 백오피스 응답을 이 스키마로 검사한 뒤에만 화면에 씁니다(외부 입력 검증).
import { z } from "zod";

import { GAME_CATEGORIES, GAME_DIFFICULTIES } from "./catalog/types";

// 게임의 지금 상태: 바로 빌릴 수 있음 · 모두 이용 중 · 쓸 수 없음(점검·폐기)
export const KioskGameAvailabilitySchema = z.enum(["available", "in-use", "unavailable"]);
export type KioskGameAvailability = z.infer<typeof KioskGameAvailabilitySchema>;

// 키오스크 게임 목록의 게임 한 개. 화면에 필요한 것만 담습니다.
export const KioskGameSchema = z.object({
  id: z.string(),
  name: z.string(),
  englishName: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  categories: z.array(z.enum(GAME_CATEGORIES)),
  minPlayers: z.number(),
  maxPlayers: z.number(),
  playTimeMin: z.number(),
  playTimeMax: z.number(),
  difficulty: z.enum(GAME_DIFFICULTIES),
  availability: KioskGameAvailabilitySchema,
  // 지금 빌릴 수 있는 박스 수
  availableCount: z.number(),
});
export type KioskGame = z.infer<typeof KioskGameSchema>;

// 한 매장의 게임 목록과 만든 시각(오프라인일 때 "언제 기준"인지 보여 줌)
export const KioskCafeGamesSchema = z.object({
  cafe: z.object({ id: z.string(), name: z.string() }),
  games: z.array(KioskGameSchema),
  generatedAt: z.string(),
});
export type KioskCafeGames = z.infer<typeof KioskCafeGamesSchema>;

// 키오스크에 보이는 예약 한 건. 손님 이름은 가린 채(김*수) 오고 전화번호는 오지 않습니다.
export const KioskReservationSchema = z.object({
  id: z.string(),
  maskedName: z.string(),
  startsAt: z.string(),
  partySize: z.number(),
  status: z.enum(["pending", "confirmed"]),
  // 키오스크에서 도착 확인을 했는지
  arrived: z.boolean(),
});
export type KioskReservation = z.infer<typeof KioskReservationSchema>;

// 현장 대기 한 건. ahead는 앞에 남은 팀 수입니다.
export const KioskWaitlistEntrySchema = z.object({
  id: z.string(),
  number: z.number(),
  maskedName: z.string(),
  partySize: z.number(),
  status: z.enum(["waiting", "called"]),
  ahead: z.number(),
});
export type KioskWaitlistEntry = z.infer<typeof KioskWaitlistEntrySchema>;

// 전화번호 뒷자리로 찾은 예약 목록
export const KioskReservationLookupSchema = z.object({ reservations: z.array(KioskReservationSchema) });
export type KioskReservationLookup = z.infer<typeof KioskReservationLookupSchema>;

// 도착 확인 뒤 돌려받는 예약
export const KioskCheckInResultSchema = z.object({ reservation: KioskReservationSchema });
export type KioskCheckInResult = z.infer<typeof KioskCheckInResultSchema>;

// 대기 현황: 지금 기다리는 팀 수와, 뒷자리로 찾은 내 대기 목록
export const KioskWaitlistStatusSchema = z.object({
  waitingTeams: z.number(),
  mine: z.array(KioskWaitlistEntrySchema),
});
export type KioskWaitlistStatus = z.infer<typeof KioskWaitlistStatusSchema>;

// 대기 등록 뒤 받은 번호표
export const KioskWaitlistJoinResultSchema = z.object({ entry: KioskWaitlistEntrySchema });
export type KioskWaitlistJoinResult = z.infer<typeof KioskWaitlistJoinResultSchema>;

// API 오류 응답. 입력 오류면 칸별 문구가 함께 옵니다.
export const KioskApiErrorSchema = z.object({
  message: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string()).optional()).optional(),
});
export type KioskApiError = z.infer<typeof KioskApiErrorSchema>;
