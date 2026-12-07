// 직원(사용자) 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export {
  canManageCatalog,
  canManageInventory,
  canRecordPlays,
  canManageReservations,
  canManageOrganization,
  visibleCafes,
  resolveCafe,
} from "./model/permissions";
export { ROLES, ROLE_LABELS, hasRole, type Role, type User } from "./model/roles";
export type { UserInput } from "./model/schema";
