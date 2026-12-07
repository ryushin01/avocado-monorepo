// 게임 카탈로그의 서버 액션(등록·수정·목록 더 받기). 등록·수정은 관리자만 할 수 있고, 바뀐 것은 변경 이력에 남깁니다.
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { recordAudit } from "@/server/audit/data";
import { getCurrentUser } from "@/server/auth/current-user";
import type { AuditAction } from "@/entities/audit";
import { canManageCatalog } from "@/entities/user";
import {
  editConflictMessage,
  formDataToObject,
  formError,
  parseVersion,
  STALE_FORM_MESSAGE,
  type FormState,
} from "@/shared/lib/form";
import { createGame, listCatalog, updateGame } from "@/server/games/data";
import { gameInputSchema, gameListFilterSchema } from "@/entities/game/index.server";
import type { BoardGame, CatalogEntry, GameListFilter } from "@/entities/game";
import type { GameSaveError } from "@/server/games/repository";
import type { ListResult } from "@/shared/lib/list";

// 권한이 없을 때·대상이 없을 때 보여 줄 안내.
const FORBIDDEN = "게임 정보는 관리자만 등록·수정할 수 있습니다.";
const NOT_FOUND = "게임을 찾을 수 없습니다. 목록을 새로고침해주세요.";

type Values = Record<string, string | string[]>;

// 등록과 수정이 공유하는 처리: 권한 → 입력 검사 → 저장 → 이력·갱신 순입니다. 저장은 save가 맡습니다.
async function submitGameForm(
  formData: FormData,
  action: AuditAction,
  save: (input: z.infer<typeof gameInputSchema>, values: Values) => Promise<BoardGame | GameSaveError | "stale">,
  done: (name: string) => string,
): Promise<FormState> {
  const values = formDataToObject(formData);
  const actor = await getCurrentUser();
  // 카탈로그는 관리자만 등록·수정합니다.
  if (!canManageCatalog(actor)) return formError(values, FORBIDDEN);

  const parsed = gameInputSchema.safeParse(values);
  if (!parsed.success) return formError(values, parsed.error);

  // 폼을 연 시점의 버전과 같을 때만 저장합니다(낙관적 잠금). 그사이 다른 직원이 고쳤다면 다시 열어 고치게 안내합니다.
  // 등록·수정의 실제 저장은 호출한 쪽이 정합니다.
  const game = await save(parsed.data, values);
  if (game === "stale") return formError(values, STALE_FORM_MESSAGE);
  if (game === "not-found") return formError(values, NOT_FOUND);
  // 다른 관리자가 먼저 고쳤으면 목록을 새로 받게 합니다.
  if (game === "changed") {
    revalidatePath("/games");
    return formError(values, editConflictMessage("이 게임을"));
  }

  await recordAudit(actor, { action, targetName: game.name });
  revalidatePath("/games");
  revalidatePath("/inventory");
  return { status: "success", message: done(game.name) };
}

export async function createGameAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return submitGameForm(formData, "game.create", createGame, (name) => `'${name}'을(를) 등록했습니다.`);
}

export async function updateGameAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return submitGameForm(
    formData,
    "game.update",
    async (input, values) => {
      const version = parseVersion(values);
      return version === null ? "stale" : updateGame(id, input, version);
    },
    (name) => `'${name}'을(를) 수정했습니다.`,
  );
}

// 모바일 목록이 갱신될 때 이미 불러온 범위를 한 번에 다시 가져올 수 있도록 넉넉히 둡니다.
const rangeSchema = z.object({
  offset: z.number().int().min(0),
  limit: z.number().int().min(1).max(500),
});

// 모바일 무한 스크롤에서 카탈로그 다음 묶음을 불러옵니다. 필터와 범위는 서버에서 다시 검증합니다.
export async function fetchCatalogAction(
  filter: GameListFilter,
  offset: number,
  limit: number,
): Promise<ListResult<CatalogEntry>> {
  // 카탈로그는 누구나 보지만 로그인은 필요합니다.
  await getCurrentUser();
  // 필터와 범위를 서버에서 다시 검증합니다.
  return listCatalog(gameListFilterSchema.parse(filter), rangeSchema.parse({ offset, limit }));
}
