"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";

import { createUserAction } from "../api/actions";
import { StaffFormDialog, type CafeOption } from "./staff-form-dialog";
import { Button } from "@avocado/ui/components/button";

// 직원 등록 버튼과 창. 폼은 수정과 같은 StaffFormDialog를 씁니다.
export function CreateStaffDialog({ cafes }: { cafes: CafeOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <StaffFormDialog
      title="직원 등록"
      description="새 직원을 등록합니다. 직원은 이메일과 초기 비밀번호로 로그인합니다."
      submitLabel="등록"
      cafes={cafes}
      action={createUserAction}
      open={open}
      onOpenChange={setOpen}
      trigger={
        // data-wheel-action: 명령 휠이 이 버튼을 '현재 화면의 작업'으로 가져갑니다.
        <Button data-wheel-action>
          <UserPlus />
          직원 등록
        </Button>
      }
    />
  );
}
