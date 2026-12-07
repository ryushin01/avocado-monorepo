// 예약 확인 화면(서버 컴포넌트). 손님이 전화번호 뒷자리로 오늘 예약을 찾아 도착을 알립니다.
import type { Metadata } from "next";

import { cn } from "@avocado/ui/lib/utils";

import { IdleReturn } from "@/shared/ui/idle-return";
import { KIOSK_GUTTER, KioskHeader, KioskTitle } from "@/shared/ui/kiosk-header";
import { ReservationFlow } from "./reservation-flow";

// 탭 제목: "예약 확인 · …"(레이아웃의 제목 틀이 뒤를 붙임)
export const metadata: Metadata = { title: "예약 확인" };

export default function ReservationPage() {
  return (
    <>
      <KioskHeader current="reservation" />
      {/* 본문 바로가기의 목적지. tabIndex=-1이라 링크로 초점을 받을 수 있습니다. */}
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "grid w-full flex-1 content-start gap-10 pt-4 pb-16 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:grid-cols-[1fr_1.15fr]",
          KIOSK_GUTTER,
        )}
      >
        {/* 90초 동안 손대지 않으면 처음 화면으로 돌아갈지 묻습니다. */}
        <IdleReturn />
        <KioskTitle label="Reservation" serif="예약" sans="확인" />
        <ReservationFlow />
      </main>
    </>
  );
}
