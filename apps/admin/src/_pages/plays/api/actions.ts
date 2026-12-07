// 이용 기록의 서버 액션(시작·반납·취소·목록). 매장별 권한을 확인하고, 이용 기록이 바뀌면 그 값을 쓰는 화면을 다시 가져옵니다.
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getCurrentUser } from "@/server/auth/current-user";
import { canRecordPlays } from "@/entities/user";
import { formDataToObject, formError, type ActionResult, type FormState } from "@/shared/lib/form";
import type { ListResult } from "@/shared/lib/list";
import { cancelPlay, listPlayHistory, listRentableGames, returnPlay, startPlay } from "@/server/plays/data";
import { playHistoryFilterSchema, playStartSchema } from "@/entities/play/index.server";
import { minutesBetween } from "@/shared/lib/kst-time";
import type { PlayEntry, PlayHistoryFilter, RentableGame } from "@/entities/play";

// 권한이 없을 때·기록이 없을 때 보여 줄 안내.
const FORBIDDEN = "이 매장의 이용 기록을 관리할 권한이 없습니다.";
const NOT_FOUND = "이용 중인 기록을 찾을 수 없습니다. 이미 반납했을 수 있습니다.";

// 액션마다 서버에서 다시 권한을 확인합니다.
async function hasAccess(cafeId: string) {
  return canRecordPlays(await getCurrentUser(), cafeId);
}

// 이용 기록이 바뀌면 영향받는 화면을 모두 다시 가져옵니다.
function revalidate() {
  revalidatePath("/plays");
  // 재고 화면의 '이용 중' 수
  revalidatePath("/inventory");
  // 매장 목록의 이용 중 수
  revalidatePath("/cafes");
  // 대시보드의 이용 중 수·인기 순위
  revalidatePath("/");
}

export async function startPlayAction(cafeId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const values = formDataToObject(formData);
  if (!(await hasAccess(cafeId))) return formError(values, FORBIDDEN);

  const parsed = playStartSchema.safeParse(values);
  if (!parsed.success) return formError(values, parsed.error);

  // 폐점·없는 게임·박스 없음 같은 이유는 폼 전체 오류로 알립니다.
  const result = await startPlay(cafeId, parsed.data);
  // 폐점한 매장.
  if (result === "closed") return formError(values, "폐점한 매장입니다.");
  // 없는 게임.
  if (result === "not-found") return formError(values, "없는 게임입니다.");
  // 남은 박스가 없거나 이용 가능 상태가 아님.
  if (result === "unavailable") {
    return formError(values, "남은 박스가 없거나 이용 가능 상태가 아닌 게임입니다.");
  }

  revalidate();
  return { status: "success", message: `'${result.game.name}' 이용을 시작했습니다.` };
}

// 반납: 이용 시작부터 지금까지의 분을 알림에 적습니다.
export async function returnPlayAction(cafeId: string, id: string): Promise<ActionResult> {
  if (!(await hasAccess(cafeId))) return { ok: false, message: FORBIDDEN };
  // 이미 반납했거나 없는 기록이면 알립니다.
  const entry = await returnPlay(cafeId, id);
  if (!entry) return { ok: false, message: NOT_FOUND };
  revalidate();
  // 이용 시작부터 반납까지의 분.
  const minutes = minutesBetween(entry.startedAt, entry.returnedAt!);
  return {
    ok: true,
    message: `'${entry.game.name}'을(를) 반납했습니다. (이용 ${minutes}분)`,
  };
}

// 이용 기록 취소: 잘못 입력했을 때만 쓰며, 지운 기록은 인기 순위에도 들어가지 않습니다.
export async function cancelPlayAction(cafeId: string, id: string, gameName: string): Promise<ActionResult> {
  if (!(await hasAccess(cafeId))) return { ok: false, message: FORBIDDEN };
  // 이용 중인 기록만 지울 수 있습니다.
  if (!(await cancelPlay(cafeId, id))) return { ok: false, message: NOT_FOUND };
  revalidate();
  return { ok: true, message: `'${gameName}' 이용 기록을 취소했습니다.` };
}

// 이용 시작 창에서 고를 수 있는 게임.
export async function listRentableGamesAction(cafeId: string): Promise<RentableGame[]> {
  if (!(await hasAccess(cafeId))) return [];
  return listRentableGames(cafeId);
}

// 목록 범위 검사: 한 번에 최대 500건까지 받습니다.
const rangeSchema = z.object({
  offset: z.number().int().min(0),
  limit: z.number().int().min(1).max(500),
});

// 모바일 무한 스크롤에서 지난 기록 다음 묶음을 불러옵니다.
export async function fetchPlayHistoryAction(
  cafeId: string,
  filter: PlayHistoryFilter,
  offset: number,
  limit: number,
): Promise<ListResult<PlayEntry>> {
  // 권한이 없으면 빈 결과.
  if (!(await hasAccess(cafeId))) return { items: [], total: 0 };
  return listPlayHistory(cafeId, playHistoryFilterSchema.parse(filter), rangeSchema.parse({ offset, limit }));
}
