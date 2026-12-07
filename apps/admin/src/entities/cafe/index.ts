// 매장 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export type { CafeInput, CafeTableInput } from "./model/schema";
export { CAFE_STATUS_LABELS, type CafeStatus, type Cafe, type CafeOverview } from "./model/types";
export { type KioskDevice } from "./model/kiosk-device";
export { TABLE_SEATS_MAX, type CafeTable } from "./model/table";
