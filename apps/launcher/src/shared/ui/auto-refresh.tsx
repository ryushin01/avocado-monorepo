// 서버 컴포넌트 화면에 끼워 넣는 자동 새로 고침 조각입니다. 훅은 클라이언트에서만 쓸 수 있어 이 작은 컴포넌트로 감쌌습니다.
"use client";

import { useAutoRefresh } from "@avocado/ui/hooks/use-auto-refresh";

// seconds초마다(화면이 보일 때만) 서버 데이터를 다시 받습니다. 아무것도 그리지 않습니다.
export function AutoRefresh({ seconds }: { seconds: number }) {
  useAutoRefresh(seconds * 1000);
  return null;
}
