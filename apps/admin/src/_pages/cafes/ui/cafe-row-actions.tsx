"use client";

import { Armchair, DoorClosed, DoorOpen, KeyRound, MoreHorizontal, Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { closeCafeAction, reopenCafeAction, updateCafeAction } from "../api/actions";
import { CafeFormDialog } from "./cafe-form-dialog";
import { CafeTablesDialog } from "./cafe-tables-dialog";
import { KioskDevicesDialog } from "./kiosk-devices-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@avocado/ui/components/alert-dialog";
import { Button } from "@avocado/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@avocado/ui/components/dropdown-menu";
import type { CafeOverview } from "@/entities/cafe";
import type { ActionResult } from "@/shared/lib/form";

// 매장 한 줄의 작업 메뉴(수정·키오스크 토큰·테이블·폐점/재개)와 각 작업의 창을 묶습니다.
export function CafeRowActions({ cafe }: { cafe: CafeOverview }) {
  const [editOpen, setEditOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [tablesOpen, setTablesOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  // 서버 액션을 실행하고 결과를 알림(토스트)으로 보여 줍니다. 성공하면 onDone을 부릅니다.
  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    // 서버 액션을 부르는 동안 버튼을 막고, 결과를 알림으로 보여 줍니다.
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        // 성공하면 알림을 띄우고 뒤처리(창 닫기)를 합니다.
        toast.success(result.message);
        onDone?.();
      } else {
        toast.error(result.message);
      }
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" aria-label={`${cafe.name} 메뉴`} disabled={pending} />}
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil />
            정보 수정
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setKioskOpen(true)}>
            <KeyRound />
            키오스크 토큰
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTablesOpen(true)}>
            <Armchair />
            테이블
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {cafe.status === "open" ? (
            <DropdownMenuItem variant="destructive" onClick={() => setCloseOpen(true)}>
              <DoorClosed />
              폐점 처리
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => run(() => reopenCafeAction(cafe.id))}>
              <DoorOpen />
              운영 재개
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <CafeFormDialog
        title="매장 정보 수정"
        description={`'${cafe.name}'의 정보를 수정합니다.`}
        submitLabel="저장"
        cafe={cafe}
        action={updateCafeAction.bind(null, cafe.id)}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      {/* 열 때마다 새로 그려, 발급 직후 보여 준 토큰을 다음에 열 때 남기지 않습니다. */}
      <KioskDevicesDialog
        key={kioskOpen ? "open" : "closed"}
        cafeId={cafe.id}
        cafeName={cafe.name}
        open={kioskOpen}
        onOpenChange={setKioskOpen}
      />

      {/* 열 때마다 새로 그려 목록과 입력 칸을 처음 상태로 시작합니다. */}
      <CafeTablesDialog
        key={tablesOpen ? "tables-open" : "tables-closed"}
        cafeId={cafe.id}
        cafeName={cafe.name}
        open={tablesOpen}
        onOpenChange={setTablesOpen}
      />

      {/* 폐점은 되돌릴 수는 있지만 영향이 커서 한 번 더 확인합니다. */}
      <AlertDialog open={closeOpen} onOpenChange={setCloseOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>폐점 처리할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              &lsquo;{cafe.name}&rsquo;을(를) 대시보드 집계와 재고 관리·이용 기록의 매장 선택에서 뺍니다. 재고와 이용
              기록은 지우지 않으며, 언제든 운영을 다시 시작할 수 있습니다.
              {cafe.staffCount > 0 &&
                ` 소속 스태프 ${cafe.staffCount}명은 다른 매장으로 옮기기 전까지 재고·이용 기록을 볼 수 없습니다.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() =>
                run(
                  () => closeCafeAction(cafe.id),
                  () => setCloseOpen(false),
                )
              }
            >
              폐점 처리
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
