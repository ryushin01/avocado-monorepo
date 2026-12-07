"use client";

import { UserPlus } from "lucide-react";
import { Fragment, useState } from "react";

import { Button } from "@avocado/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@avocado/ui/components/dialog";
import { FieldGroup } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";

import { addWaitlistAction } from "../api/actions";
import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import { useDialogForm } from "@/shared/lib/use-dialog-form";
import { FormTextField } from "@/shared/ui/form-text-field";
import { DialogFormFooter } from "@/shared/ui/dialog-form-footer";

// 카운터에서 직원이 대신 대기를 등록할 때 쓰는 창입니다(보통은 손님이 키오스크에서 등록).
export function AddWaitlistDialog({ cafeId }: { cafeId: string }) {
  const [open, setOpen] = useState(false);
  const form = useDialogForm(addWaitlistAction.bind(null, cafeId), {
    defaults: { name: "", phone: "", partySize: "2" },
    onSuccess: () => setOpen(false),
  });
  const field = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <FormTextField formState={form} idPrefix="waitlist" name={name} label={label} {...props} />
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* data-wheel-action: 명령 휠이 이 버튼을 '현재 화면의 작업'으로 가져갑니다. */}
      <DialogTrigger data-wheel-action render={<Button variant="outline" />}>
        <UserPlus />
        대기 등록
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <form action={form.formAction} noValidate>
          <DialogHeader>
            <DialogTitle>현장 대기 등록</DialogTitle>
            <DialogDescription>
              카운터에서 직접 받은 대기를 등록합니다. 번호는 오늘 순서대로 매겨집니다.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <FormErrorAlert message={form.formError} />
            {/* 실패하면 입력 칸만 다시 그려 입력값을 되살립니다. 폼 오류 영역과 버튼 줄은 그대로 두어 바뀐 오류가 읽히고 제출 버튼의 초점도 남습니다. */}
            <Fragment key={form.formKey}>
              <div className="grid grid-cols-2 gap-4">
                {field("name", "이름")}
                {field("partySize", "인원", { type: "number", inputMode: "numeric", min: 1 })}
              </div>
              {field("phone", "휴대전화", { type: "tel", inputMode: "tel", placeholder: "010-1234-5678" })}
            </Fragment>
          </FieldGroup>
          <DialogFormFooter submitLabel="등록" pending={form.pending} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
