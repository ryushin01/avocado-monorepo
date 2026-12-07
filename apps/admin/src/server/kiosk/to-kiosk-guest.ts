import type { KioskReservation, KioskWaitlistEntry } from "@avocado/domain/kiosk";

import { maskName } from "@/entities/guest";
import type { Reservation } from "@/entities/reservation";
import type { WaitlistPosition } from "@/server/waitlist/repository";

// 키오스크로 보낼 예약. 이름은 가리고 전화번호는 빼고 보냅니다.
export const toKioskReservation = (r: Reservation): KioskReservation => ({
  id: r.id,
  maskedName: maskName(r.name),
  startsAt: r.startsAt,
  partySize: r.partySize,
  status: r.status === "pending" ? "pending" : "confirmed",
  arrived: Boolean(r.arrivedAt),
});

// 키오스크로 보낼 대기. 이름은 가리고 전화번호는 빼고 보냅니다.
export const toKioskWaitlistEntry = (e: WaitlistPosition): KioskWaitlistEntry => ({
  id: e.id,
  number: e.number,
  maskedName: maskName(e.name),
  partySize: e.partySize,
  status: e.status === "called" ? "called" : "waiting",
  ahead: e.ahead,
});
