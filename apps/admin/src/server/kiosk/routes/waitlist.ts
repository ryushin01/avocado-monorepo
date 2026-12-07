import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { KioskWaitlistJoinResult, KioskWaitlistStatus } from "@avocado/domain/kiosk";

import { kioskError, kioskJson, rejectOverKioskLimit, rejectUnauthorizedKiosk } from "@/server/kiosk/auth";
import { findOpenCafe } from "@/server/kiosk/open-cafe";
import { toKioskWaitlistEntry } from "@/server/kiosk/to-kiosk-guest";
import { addToWaitlist, countActiveWaitlist, findWaitlistForKiosk } from "@/server/reservations/data";
import { phoneLast4Schema } from "@/entities/reservation/index.server";
import { waitlistInputSchema } from "@/entities/waitlist/index.server";

// 지금 대기 팀 수. phone4를 주면 내 대기 순서도 알려 줍니다.
export async function GET(request: Request, ctx: RouteContext<"/api/kiosk/cafes/[cafeId]/waitlist">) {
  const { cafeId } = await ctx.params;
  const denied = await rejectUnauthorizedKiosk(request, cafeId);
  if (denied) return denied;
  const cafe = await findOpenCafe(cafeId);
  if (!cafe) return kioskError(404, "운영 중인 매장이 아닙니다.");

  // phone4가 있으면 내 순서도 함께 찾습니다.
  const raw = new URL(request.url).searchParams.get("phone4");
  let mine: KioskWaitlistStatus["mine"] = [];
  // 손님 정보를 찾는 요청이므로 횟수 제한을 겁니다.
  if (raw !== null) {
    const limited = await rejectOverKioskLimit(request, cafeId);
    if (limited) return limited;
    const phone4 = phoneLast4Schema.safeParse(raw);
    // 뒷자리 4자리 형식이 아니면 400.
    if (!phone4.success) return kioskError(400, phone4.error.issues[0].message);
    mine = (await findWaitlistForKiosk(cafe.id, phone4.data)).map(toKioskWaitlistEntry);
  }
  // 줄 서 있는 팀 수와 내 대기를 돌려줍니다.
  return kioskJson<KioskWaitlistStatus>({ waitingTeams: await countActiveWaitlist(cafe.id), mine });
}

// 키오스크 '대기 등록'.
export async function POST(request: Request, ctx: RouteContext<"/api/kiosk/cafes/[cafeId]/waitlist">) {
  const { cafeId } = await ctx.params;
  const denied = await rejectUnauthorizedKiosk(request, cafeId);
  if (denied) return denied;
  // 대기 등록은 횟수 제한을 겁니다.
  const limited = await rejectOverKioskLimit(request, cafeId);
  if (limited) return limited;
  const cafe = await findOpenCafe(cafeId);
  if (!cafe) return kioskError(404, "운영 중인 매장이 아닙니다.");

  // 본문이 JSON이 아니면 null로 받아 입력 오류로 처리합니다.
  const parsed = waitlistInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return kioskError(400, "입력을 확인해주세요.", z.flattenError(parsed.error).fieldErrors);
  }
  const result = await addToWaitlist(cafe.id, parsed.data);
  // 같은 전화번호가 이미 줄에 있는 경우.
  if (result === "duplicate") {
    return kioskError(409, "이 전화번호로 이미 대기 중입니다. '내 순서 확인'에서 확인해주세요.", {
      phone: ["이 전화번호로 이미 대기 중입니다."],
    });
  }
  // 그 밖의 실패(매장 없음·폐점)는 404.
  if (typeof result === "string") return kioskError(404, "운영 중인 매장이 아닙니다.");

  revalidatePath("/reservations");
  return kioskJson<KioskWaitlistJoinResult>({ entry: toKioskWaitlistEntry(result) });
}
