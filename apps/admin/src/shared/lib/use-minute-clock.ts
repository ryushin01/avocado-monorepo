"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

// 모든 구독자가 타이머 하나를 함께 씁니다. 분이 바뀔 때만 다시 그리면 되므로
// 스냅샷을 분 단위로 내려서, 같은 분 안에서는 같은 값을 돌려줍니다.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 처음 구독자가 생기면 타이머를 시작합니다(15초마다 확인).
  timer ??= setInterval(() => listeners.forEach((l) => l()), 15_000);
  return () => {
    listeners.delete(listener);
    // 마지막 구독자가 사라지면 타이머를 멈춥니다.
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

// 시각을 분 단위로 내립니다.
const minuteOf = (time: number) => Math.floor(time / MINUTE) * MINUTE;

// 지금 시각(분 단위로 내림). 서버에서 그린 시각(serverNow)으로 하이드레이션한 뒤, 브라우저 시각으로 바꾸고 분이 바뀔 때마다 갱신합니다.
export function useMinuteClock(serverNow: number) {
  return useSyncExternalStore(
    subscribe,
    // 브라우저에서는 지금 시각의 분 단위 값을 씁니다.
    () => minuteOf(Date.now()),
    // 서버에서는 서버가 보낸 시각을 써서 하이드레이션 불일치를 막습니다.
    () => minuteOf(serverNow),
  );
}
