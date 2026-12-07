// 홍보 사이트 온라인 예약과 백오피스 예약 API가 주고받는 데이터 모양(계약)입니다.
// zod 스키마 하나로 타입과 실행 중 검증을 함께 얻습니다(z.infer가 스키마에서 타입을 뽑아 줌).
import { z } from "zod";

// 예약할 수 있는 매장 한 곳. 주소와 전화번호는 없을 수도 있습니다.
export const BookingCafeSchema = z.object({
  id: z.string(),
  name: z.string(),
  region: z.string(),
  address: z.string().optional(),
  phone: z.string().optional(),
});
export type BookingCafe = z.infer<typeof BookingCafeSchema>;

// 예약 화면을 처음 열 때 받는 선택지: 매장 목록, 고를 수 있는 날짜, 한 번에 받을 수 있는 최대 인원
export const BookingOptionsSchema = z.object({
  cafes: z.array(BookingCafeSchema),
  dates: z.array(z.string()),
  maxPartySize: z.number(),
});
export type BookingOptions = z.infer<typeof BookingOptionsSchema>;

// 시간대 한 칸과 그 시각에 자리가 있는지 여부
export const BookingSlotSchema = z.object({
  time: z.string(),
  available: z.boolean(),
});
export type BookingSlot = z.infer<typeof BookingSlotSchema>;

// 매장·날짜·인원을 고른 뒤 받는 시간대 목록
export const BookingAvailabilitySchema = z.object({
  cafe: z.object({ id: z.string(), name: z.string() }),
  date: z.string(),
  partySize: z.number(),
  slots: z.array(BookingSlotSchema),
});
export type BookingAvailability = z.infer<typeof BookingAvailabilitySchema>;

// 손님이 보내는 예약 신청. 서버가 다시 검증하므로 여기서는 타입만 둡니다.
export type BookingRequest = {
  date: string;
  time: string;
  partySize: number;
  name: string;
  phone: string;
  memo?: string;
  // 개인정보 수집·이용 동의 체크 여부
  agreed: boolean;
};

// 예약이 잡혔을 때 돌려받는 내용(배정된 테이블 포함)
export const BookingResultSchema = z.object({
  reservation: z.object({
    id: z.string(),
    cafeName: z.string(),
    startsAt: z.string(),
    partySize: z.number(),
    table: z.string(),
  }),
});
export type BookingResult = z.infer<typeof BookingResultSchema>;

// 예약하지 못했을 때의 오류. code로 원인(입력 오류·만석·중복·휴점·요청 과다·서버 불가)을 나눠 화면 문구를 고릅니다.
export const BookingErrorSchema = z.object({
  code: z.enum(["invalid", "full", "duplicate", "closed", "rate-limited", "unavailable"]),
  message: z.string(),
  // 칸별 오류 문구(칸 이름 → 문구 목록). 입력 오류일 때만 옵니다.
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});
export type BookingError = z.infer<typeof BookingErrorSchema>;
