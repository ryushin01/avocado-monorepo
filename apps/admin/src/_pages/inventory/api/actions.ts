// 매장 재고의 서버 액션(추가·수정·상태 변경·제외·목록 더 받기). 매장별 권한을 확인하고, 바뀐 것은 변경 이력에 남깁니다.
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { recordAudit } from "@/server/audit/data";
import { getCurrentUser } from "@/server/auth/current-user";
import { canManageInventory } from "@/entities/user";
import {
  editConflictMessage,
  formDataToObject,
  formError,
  parseVersion,
  STALE_FORM_MESSAGE,
  type ActionResult,
  type FormState,
} from "@/shared/lib/form";
import type { BoardGame } from "@/entities/game";
import {
  addInventory,
  getInventory,
  listAddableGames,
  listInventory,
  removeInventory,
  updateInventory,
} from "@/server/inventory/data";
import {
  INVENTORY_STATUS_LABELS,
  type InventoryEntry,
  type InventoryFilter,
  type InventoryStatus,
} from "@/entities/inventory";
import {
  inventoryAddSchema,
  inventoryEditSchema,
  inventoryFilterSchema,
  inventoryStatusSchema,
} from "@/entities/inventory/index.server";
import type { ListResult } from "@/shared/lib/list";

import { describeInventoryChange } from "../model/describe-change";

// 권한이 없을 때·대상이 없을 때·이용 중일 때 보여 줄 안내.
const FORBIDDEN = "이 매장의 재고를 관리할 권한이 없습니다.";
const NOT_FOUND = "재고를 찾을 수 없습니다. 목록을 새로고침해주세요.";
const IN_USE_REMOVE = "손님이 이용 중인 박스가 있어 제외할 수 없습니다. 반납 후 다시 시도해주세요.";

// 액션마다 서버에서 다시 권한을 확인합니다. 화면에서 숨긴 것만으로는 막을 수 없습니다.
async function hasAccess(cafeId: string) {
  // 매장별 재고 권한을 확인합니다.
  return canManageInventory(await getCurrentUser(), cafeId);
}

// 재고가 바뀌면 그 값을 보여 주는 화면을 모두 다시 가져옵니다.
function revalidate() {
  revalidatePath("/inventory");
  // 카탈로그의 보유 매장 수·총 수량
  revalidatePath("/games");
  // 대시보드
  revalidatePath("/");
  // 빌려줄 수 있는 게임
  revalidatePath("/plays");
}

export async function addInventoryAction(cafeId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const values = formDataToObject(formData);
  const actor = await getCurrentUser();
  // 해당 매장의 재고를 관리할 수 있는 직원인지 확인.
  if (!canManageInventory(actor, cafeId)) return formError(values, FORBIDDEN);

  const parsed = inventoryAddSchema.safeParse(values);
  if (!parsed.success) return formError(values, parsed.error);

  const entry = await addInventory(cafeId, parsed.data.gameId, parsed.data.quantity);
  // 이미 보유 중이거나 없는 게임이면 null로 옵니다.
  if (!entry) return formError(values, "이미 보유 중이거나 없는 게임입니다.");

  await recordAudit(actor, {
    action: "inventory.add",
    targetName: entry.game.name,
    cafeId,
    detail: `수량 ${entry.quantity}개`,
  });
  revalidate();
  return { status: "success", message: `'${entry.game.name}'을(를) 재고에 추가했습니다.` };
}

export async function editInventoryAction(
  cafeId: string,
  gameId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = formDataToObject(formData);
  const actor = await getCurrentUser();
  if (!canManageInventory(actor, cafeId)) return formError(values, FORBIDDEN);

  const parsed = inventoryEditSchema.safeParse(values);
  if (!parsed.success) return formError(values, parsed.error);

  // 폼을 연 시점의 버전과 같을 때만 저장합니다(낙관적 잠금).
  const version = parseVersion(values);
  // 숨은 칸의 버전이 없으면 오래된 화면입니다.
  if (version === null) return formError(values, STALE_FORM_MESSAGE);

  // 변경 이력에 바뀐 값을 적으려고 저장 전 값을 미리 읽어 둡니다.
  // 변경 이력에 바뀐 값을 적으려고 수정 전 값을 읽습니다.
  const before = await getInventory(cafeId, gameId);
  const entry = await updateInventory(cafeId, gameId, parsed.data, version);
  if (entry === "not-found") return formError(values, NOT_FOUND);
  // 폼을 연 뒤 다른 직원이 먼저 바꿨으면 알립니다.
  if (entry === "changed") {
    revalidate();
    return formError(values, editConflictMessage("이 재고를"));
  }
  // 이용 중인 박스보다 적게 줄일 수는 없습니다.
  // 이용 중인 박스보다 적게 줄일 수는 없습니다.
  if (entry === "in-use") {
    const current = await getInventory(cafeId, gameId);
    return {
      status: "error",
      fieldErrors: {
        quantity: [`지금 이용 중인 ${current?.inUse ?? ""}개보다 적게 줄일 수 없습니다.`],
      },
      values,
    };
  }

  await recordAudit(actor, {
    action: "inventory.update",
    targetName: entry.game.name,
    cafeId,
    detail: describeInventoryChange(before, entry),
  });
  revalidate();
  return { status: "success", message: `'${entry.game.name}' 재고를 수정했습니다.` };
}

export async function changeInventoryStatusAction(
  cafeId: string,
  gameId: string,
  status: InventoryStatus,
): Promise<ActionResult> {
  const actor = await getCurrentUser();
  if (!canManageInventory(actor, cafeId)) return { ok: false, message: FORBIDDEN };
  const parsed = inventoryStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, message: "알 수 없는 상태입니다." };

  const before = await getInventory(cafeId, gameId);
  // 상태만 바꿀 때는 버전을 확인하지 않습니다.
  const entry = await updateInventory(cafeId, gameId, { status: parsed.data });
  if (typeof entry === "string") return { ok: false, message: NOT_FOUND };

  await recordAudit(actor, {
    action: "inventory.status",
    targetName: entry.game.name,
    cafeId,
    detail: describeInventoryChange(before, entry),
  });
  revalidate();
  return {
    ok: true,
    message: `'${entry.game.name}' 상태를 '${INVENTORY_STATUS_LABELS[entry.status]}'(으)로 변경했습니다.`,
  };
}

export async function removeInventoryAction(cafeId: string, gameId: string, gameName: string): Promise<ActionResult> {
  const actor = await getCurrentUser();
  if (!canManageInventory(actor, cafeId)) return { ok: false, message: FORBIDDEN };
  // 이용 중인 박스가 있으면 제외할 수 없습니다.
  const result = await removeInventory(cafeId, gameId);
  if (result === "not-found") return { ok: false, message: NOT_FOUND };
  if (result === "in-use") return { ok: false, message: IN_USE_REMOVE };
  await recordAudit(actor, { action: "inventory.remove", targetName: gameName, cafeId });
  revalidate();
  return { ok: true, message: `'${gameName}'을(를) 재고에서 제외했습니다.` };
}

// 목록 범위 검사: 한 번에 최대 500건까지 받습니다.
const rangeSchema = z.object({
  offset: z.number().int().min(0),
  limit: z.number().int().min(1).max(500),
});

// 모바일 무한 스크롤에서 재고 다음 묶음을 불러옵니다.
export async function fetchInventoryAction(
  cafeId: string,
  filter: InventoryFilter,
  offset: number,
  limit: number,
): Promise<ListResult<InventoryEntry>> {
  // 권한이 없으면 빈 결과를 돌려줍니다.
  if (!(await hasAccess(cafeId))) return { items: [], total: 0 };
  // 필터와 범위를 서버에서 다시 검증합니다.
  return listInventory(cafeId, inventoryFilterSchema.parse(filter), rangeSchema.parse({ offset, limit }));
}

// 재고 추가 창의 게임 검색. 이 매장에 아직 없는 게임만 돌려줍니다.
export async function searchAddableGamesAction(cafeId: string, q: string): Promise<BoardGame[]> {
  if (!(await hasAccess(cafeId))) return [];
  return listAddableGames(cafeId, z.string().trim().max(100).parse(q) || undefined);
}
