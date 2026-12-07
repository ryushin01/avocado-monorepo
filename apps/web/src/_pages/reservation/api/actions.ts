"use server";

import type { BookingResult, BookingSlot } from "@avocado/domain/booking";

import { fetchBookingAvailability, submitBooking } from "@/shared/api";

// 칸별 입력값. 서버가 거절해도 다시 그린 폼에 되살리려고 상태에 함께 담습니다.
export type BookingFormValues = { time: string; name: string; phone: string; memo: string; agreed: boolean };

// 폼 상태: 처음 · 성공 · 오류.
export type BookingFormState =
  | { status: "idle" }
  | { status: "success"; reservation: BookingResult["reservation"] }
  | {
      // 칸별 오류. 고칠 칸이 없으면 비어 있고 message를 알림 영역에 보입니다.
      status: "error";
      message: string;
      fieldErrors: Record<string, string[]>;
      // 다시 그린 폼에 되살릴 입력값.
      values: BookingFormValues;
      // 그사이 자리가 찼을 때 새로 받은 빈 시각.
      slots?: BookingSlot[];
      // 보낼 때마다 늘어 폼을 다시 그립니다(입력값을 되살리기 위해).
      attempt: number;
    };

// 보냈는데 응답을 받지 못한 경우의 안내. 예약이 됐을 수도 있으므로, 같은 내용으로 다시 보내면 이미 된 예약을 확인해 줍니다
// (백오피스가 같은 번호·시각·인원의 재전송은 기존 예약으로 돌려줌).
const UNCERTAIN =
  "예약 결과를 확인하지 못했습니다. 같은 내용으로 한 번 더 예약하기를 누르시면 이미 된 예약은 그대로 확인해 드립니다. 계속되면 매장으로 전화해 주세요.";
const NO_TIMES_LEFT = "이날은 남은 빈 시간이 없습니다. 위에서 다른 날짜나 매장을 골라 주세요.";

// 온라인 예약 보내기. 입력 검증과 테이블 배정은 백오피스가 하고, 여기서는 결과를 화면 상태로 바꿉니다.
export async function bookAction(prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const cafeId = text("cafe");
  const date = text("date");
  const partySize = Number(text("partySize"));
  const values: BookingFormValues = {
    time: text("time"),
    name: text("name"),
    phone: text("phone"),
    memo: text("memo"),
    agreed: formData.get("agreed") !== null,
  };
  const attempt = (prev.status === "error" ? prev.attempt : 0) + 1;
  // 앞서 자리가 차서 새로 받은 빈 시각은 다음 오류에서도 그대로 보여 줍니다.
  const slots = prev.status === "error" ? prev.slots : undefined;

  const result = await submitBooking(cafeId, {
    date,
    time: values.time,
    partySize,
    name: values.name,
    phone: values.phone,
    memo: values.memo || undefined,
    agreed: values.agreed,
  });
  // 응답이 거절이 아니면(연결 실패·시간 초과) 예약 여부를 알 수 없으므로 같은 내용으로 다시 시도하게 안내합니다.
  if (result.ok) return { status: "success", reservation: result.data.reservation };
  if (result.reason !== "rejected" || !result.error) {
    return { status: "error", message: UNCERTAIN, fieldErrors: {}, values, slots, attempt };
  }

  const { code, message, fieldErrors = {} } = result.error;
  if (code !== "full") return { status: "error", message, fieldErrors, values, slots, attempt };
  // 그사이 다른 손님이 그 시각을 가져갔습니다. 빈 시각을 새로 받아 보여 주고 고른 시각은 비웁니다.
  const fresh = await fetchBookingAvailability(cafeId, date, partySize);
  const freshSlots = fresh.ok ? fresh.data.slots : slots;
  const timesLeft = freshSlots?.some((slot) => slot.available) ?? true;
  return {
    status: "error",
    message: timesLeft ? message : NO_TIMES_LEFT,
    fieldErrors: timesLeft ? fieldErrors : { ...fieldErrors, time: [NO_TIMES_LEFT] },
    values: { ...values, time: "" },
    slots: freshSlots,
    attempt,
  };
}
