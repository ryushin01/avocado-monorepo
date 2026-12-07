// 손님이 화면을 한동안 만지지 않으면 처음 화면으로 돌아가는 장치입니다(다음 손님이 앞 손님의 입력·확대를 이어받지 않게).
"use client";

import { useEffect, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@avocado/ui/components/alert-dialog";

// 경고를 띄운 뒤 처음 화면으로 돌아가기까지. 연장할 시간을 최소 20초 줍니다(KWCAG 6.2.1, WCAG 2.2.1).
const WARNING_SECONDS = 20;

// 화면이 확대돼 있는지(손가락으로 벌려 키운 상태)
const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

// 돌아갈 일이 있는지: 처음 화면이 아니거나, 처음 화면이라도 확대된 채 남았을 때
const shouldReturn = () => window.location.pathname !== "/" || isZoomed();

// 화면을 만진 것으로 보는 입력. 경고 창의 "계속 보기"와 화면 낭독기의 누르기(click)도 여기에 듭니다.
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "scroll", "click"] as const;

// seconds초 동안 입력이 없으면 "곧 처음 화면으로 돌아갑니다" 창을 띄우고, 20초 안에 아무것도 누르지 않으면 돌아갑니다.
// 입력이 있으면 처음부터 다시 셉니다(몇 번이든 연장 가능). 돌아갈 때는 페이지를 새로 열어 상태를 모두 지웁니다.
export function IdleReturn({ seconds = 90 }: { seconds?: number }) {
  // 경고 창이 떠 있으면 남은 초, 아니면 null
  const [remaining, setRemaining] = useState<number | null>(null);

  // 가만히 있으면 시작 화면으로 돌아가는 타이머를 설정합니다.
  useEffect(() => {
    // 타이머 번호를 effect 안 변수로 들고 있어, 정리 함수가 같은 타이머를 멈춥니다.
    let countdown: ReturnType<typeof setInterval> | undefined;
    const stopCountdown = () => {
      clearInterval(countdown);
      countdown = undefined;
    };
    // 놀고 있는 시간이 지나면 경고를 띄우고 1초마다 남은 초를 셉니다.
    const warn = () => {
      if (!shouldReturn()) return;
      // 남은 시간은 마감 시각으로 셉니다. 타이머가 늦게 불려도(절전 등) 마감이 지나면 바로 돌아갑니다.
      const deadline = Date.now() + WARNING_SECONDS * 1000;
      setRemaining(WARNING_SECONDS);
      countdown = setInterval(() => {
        const left = Math.ceil((deadline - Date.now()) / 1000);
        if (left > 0) return setRemaining(left);
        stopCountdown();
        window.location.replace("/");
      }, 1000);
    };
    // 입력이 있을 때: 모든 타이머를 멈추고 경고를 닫고 처음부터 다시 셉니다.
    let idleTimer = setTimeout(warn, seconds * 1000);
    const reset = () => {
      clearTimeout(idleTimer);
      stopCountdown();
      setRemaining(null);
      idleTimer = setTimeout(warn, seconds * 1000);
    };
    // 리스너를 signal 하나로 붙여, 정리할 때 abort() 한 번으로 모두 뗍니다.
    const listeners = new AbortController();
    // 입력이 있을 때마다 타이머를 다시 시작합니다.
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true, signal: listeners.signal }));
    return () => {
      clearTimeout(idleTimer);
      stopCountdown();
      listeners.abort();
    };
  }, [seconds]);

  // open이 remaining으로만 정해지므로, 닫는 일은 입력(reset)이 맡습니다.
  return (
    <AlertDialog open={remaining !== null}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>곧 처음 화면으로 돌아갑니다</AlertDialogTitle>
          <AlertDialogDescription>
            {remaining}초 뒤 처음 화면으로 돌아갑니다. 계속 보시려면 아래 버튼을 눌러주세요.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* 누르면 창 밖의 입력 감지(click)가 시간을 처음부터 다시 셉니다. */}
          <AlertDialogAction className="h-12 px-6 text-base">계속 보기</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
