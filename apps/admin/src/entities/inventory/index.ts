// 재고 엔티티의 공개 API입니다. 슬라이스 밖에서는 이 파일로만 가져옵니다(FSD).
export {
  INVENTORY_STATUSES,
  INVENTORY_STATUS_LABELS,
  type InventoryStatus,
  type InventoryItem,
  type InventoryEntry,
  type InventoryFilter,
  type CafeInventoryStats,
  type InventorySummary,
} from "./model/types";
export { InventoryStatusBadge, InUseBadge } from "./ui/inventory-status-badge";
