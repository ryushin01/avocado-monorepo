// 예약 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export type { OnlineBookingInput, ReservationInput, ReservationTableChoice } from "./model/schema";
export {
  ONLINE_BOOKING,
  RESERVATION_MINUTES,
  bookableDates,
  isBookableTime,
  kstStartsAt,
  onlineBookingTimes,
  overlaps,
  pickTable,
  seatProblem,
  type TakenSeat,
} from "./model/seating";
export {
  RESERVATION_STATUS_LABELS,
  RESERVATION_SOURCE_LABELS,
  OPEN_RESERVATION_STATUSES,
  SEATING_RESERVATION_STATUSES,
  canChangeReservation,
  type ReservationSource,
  type ReservationStatus,
  type Reservation,
} from "./model/types";
export { ReservationStatusBadge } from "./ui/reservation-status-badge";
