// 방문 통계(PostHog) 조각입니다. 작은 slim 빌드를 첫 화면 뒤에 늦게 받아, 첫 화면의 자바스크립트를 늘리지 않습니다.
import type { PostHog } from "posthog-js/dist/module.slim";

import { analyticsEnabled, posthogKey, posthogOptions } from "@/shared/config";

// 받아 둔 SDK(없으면 null), 받기를 포기했는지, 받기 전에 모아 둔 이벤트
let client: PostHog | null = null;
let stopped = false;
const pending: Array<[string, Record<string, unknown>]> = [];
// 받기 전에 모아 둘 이벤트의 최대 수
const MAX_PENDING = 50;

// 통계 시작. 꺼져 있거나 이미 시작했거나 포기했으면 아무것도 하지 않습니다.
export async function initAnalytics() {
  if (!analyticsEnabled || client || stopped) return;
  // 받지 못하면(오프라인·차단) 모은 이벤트를 버리고 다시 시도하지 않습니다.
  try {
    const { default: posthog } = await import("posthog-js/dist/module.slim");
    posthog.init(posthogKey, posthogOptions);
    client = posthog;
  } catch {
    stopped = true;
    pending.length = 0;
    return;
  }
  // 받는 동안 모인 이벤트를 보냅니다.
  for (const [event, properties] of pending.splice(0)) client.capture(event, properties);
}

// 이벤트 하나를 보냅니다. SDK가 아직이면 상한까지 모아 둡니다.
export function track(event: string, properties: Record<string, unknown>) {
  if (!analyticsEnabled || stopped) return;
  if (client) client.capture(event, properties);
  else if (pending.length < MAX_PENDING) pending.push([event, properties]);
}
