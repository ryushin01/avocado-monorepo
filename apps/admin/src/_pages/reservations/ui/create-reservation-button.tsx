"use client";

import { CalendarPlus } from "lucide-react";
import { useState } from "react";

import { Button } from "@avocado/ui/components/button";

import type { CafeTable } from "@/entities/cafe";

import { ReservationFormDialog } from "./reservation-form-dialog";

// 예약 등록 버튼과 창. date는 새 예약의 기본 날짜(목록에서 보고 있는 날)입니다.
export function CreateReservationButton({
  cafeId,
  date,
  tables,
}: {
  cafeId: string;
  date: string;
  tables: CafeTable[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <ReservationFormDialog
      cafeId={cafeId}
      date={date}
      tables={tables}
      open={open}
      onOpenChange={setOpen}
      trigger={
        // data-wheel-action: 명령 휠이 이 버튼을 '현재 화면의 작업'으로 가져갑니다.
        <Button data-wheel-action>
          <CalendarPlus />
          예약 등록
        </Button>
      }
    />
  );
}
