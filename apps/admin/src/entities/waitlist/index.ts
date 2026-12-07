// 현장 대기 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export type { WaitlistInput } from "./model/schema";
export {
  WAITLIST_STATUS_LABELS,
  ACTIVE_WAITLIST_STATUSES,
  canChangeWaitlist,
  type WaitlistStatus,
  type WaitlistEntry,
} from "./model/types";
export { WaitlistStatusBadge } from "./ui/waitlist-status-badge";
