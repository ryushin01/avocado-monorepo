// 화면이 보이는 동안 intervalMs마다 서버 데이터를 다시 받는 훅입니다(router.refresh).
// 탭이 숨으면 멈추고, 다시 보이면 바로 한 번 받은 뒤 이어 갑니다. 서버 컴포넌트만 다시 그리므로
// 열린 대화상자·입력 중인 값 같은 화면 상태는 그대로 남습니다. 백오피스 예약 화면과 키오스크가 씁니다.
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function useAutoRefresh(intervalMs: number) {
  const router = useRouter();

  // effect 안의 변수로 타이머 번호를 들고 있어, start·stop이 같은 타이머를 다룹니다.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    // 타이머를 멈춥니다.
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    // 혹시 남은 타이머를 멈춘 뒤 새로 시작합니다(두 개가 겹쳐 돌지 않게).
    const start = () => {
      stop();
      timer = setInterval(() => router.refresh(), intervalMs);
    };
    // 탭이 숨으면 멈추고, 다시 보이면 놓친 변경을 바로 받은 뒤 주기를 다시 시작합니다.
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return stop();
      router.refresh();
      start();
    };

    // 처음 붙을 때 화면이 보이고 있으면 바로 주기를 시작합니다.
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    // 화면을 떠나면 타이머와 리스너를 모두 정리합니다.
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [router, intervalMs]);
}
