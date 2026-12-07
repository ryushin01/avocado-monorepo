// 손님 화면이 부르는 서버 액션입니다. 브라우저에는 이 함수의 호출 주소만 있고, 토큰·백오피스 주소는 서버에만 있습니다.
"use server";

import { checkInReservation, fetchWaitlist, joinWaitlist, lookupReservations } from "./backoffice";
import type { KioskWaitlistEntry } from "@avocado/domain/kiosk";

// 뒷자리는 숫자 네 자리만 받습니다. 서버 액션도 공개 주소이므로 입력을 다시 검사합니다.
const PHONE4 = /^\d{4}$/;

// 오늘 예약 찾기
export async function lookupReservationsAction(phone4: string) {
  // 뒷자리 4자리 숫자가 아니면 백오피스에 묻지 않고 거절합니다.
  if (!PHONE4.test(phone4)) return { ok: false as const, reason: "rejected" as const };
  return lookupReservations(phone4);
}

// 도착 알림
export async function checkInAction(id: string, phone4: string) {
  if (!PHONE4.test(phone4)) return { ok: false as const, reason: "rejected" as const };
  return checkInReservation(id, phone4);
}

// 내 대기 찾기
export async function lookupWaitlistAction(phone4: string) {
  if (!PHONE4.test(phone4)) return { ok: false as const, reason: "rejected" as const };
  return fetchWaitlist(phone4);
}

// 대기 등록 폼의 상태: 처음 · 오류(문구·칸별 오류·입력값) · 완료(번호표)
export type JoinState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors: Partial<Record<string, string[]>>; values: Record<string, string> }
  | { status: "done"; entry: KioskWaitlistEntry };

// useActionState가 받는 서버 액션. 폼 값을 읽어 백오피스에 등록을 요청하고 결과를 상태로 돌려줍니다.
export async function joinWaitlistAction(_prev: JoinState, formData: FormData): Promise<JoinState> {
  // 실패해도 입력값(비밀번호가 아니므로)을 돌려줘 폼이 되살립니다. 인원은 글자로 받아 숫자로 바꿔 보냅니다.
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    partySize: String(formData.get("partySize") ?? "2"),
  };
  const result = await joinWaitlist({ ...values, partySize: Number(values.partySize) });
  // 성공하면 등록된 대기 정보를 돌려줍니다.
  if (result.ok) return { status: "done", entry: result.data.entry };
  // 입력 오류면 백오피스가 준 문구를, 연결 문제면 일반 안내를 보입니다.
  return {
    status: "error",
    message:
      result.reason === "rejected"
        ? (result.error?.message ?? "입력을 확인해주세요.")
        : "매장 시스템에 연결할 수 없습니다. 직원에게 문의해주세요.",
    fieldErrors: result.error?.fieldErrors ?? {},
    values,
  };
}
