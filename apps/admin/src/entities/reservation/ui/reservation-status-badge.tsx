import { Badge } from "@avocado/ui/components/badge";

import { RESERVATION_STATUS_LABELS, type ReservationStatus } from "../model/types";

const RESERVATION_VARIANT = {
  pending: "outline",
  confirmed: "default",
  seated: "secondary",
  cancelled: "outline",
  no_show: "destructive",
} as const satisfies Record<ReservationStatus, string>;

// 예약 상태 배지. 노쇼는 눈에 띄게(destructive) 보입니다.
export function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  return <Badge variant={RESERVATION_VARIANT[status]}>{RESERVATION_STATUS_LABELS[status]}</Badge>;
}
