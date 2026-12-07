"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { toast } from "sonner";

import { Button } from "@avocado/ui/components/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";

import { changePasswordAction } from "../api/actions";
import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import type { FormState } from "@/shared/lib/form";
import { descriptionIdOf, errorIdOf, fieldA11y } from "@/shared/lib/field-a11y";

// 입력 칸 정의. hint가 있으면 칸 아래에 안내 문구를 붙입니다.
const FIELDS = [
  { name: "current", label: "지금 비밀번호", autoComplete: "current-password" },
  { name: "next", label: "새 비밀번호", autoComplete: "new-password", hint: "8자 이상" },
  { name: "confirm", label: "새 비밀번호 확인", autoComplete: "new-password" },
] as const;

// 칸마다 고유한 id(레이블·오류 연결용).
const idOf = (name: string) => `password-${name}`;

// 비밀번호 변경 폼. 성공하면 알림을 띄우고 대시보드로 이동합니다.
export function ChangePasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(
    // 성공했을 때 할 일(알림·이동)은 effect가 아니라 액션 안에서 결과를 받은 바로 그 자리에서 합니다.
    async (prev, formData) => {
      // 성공하면 알림을 띄우고 대시보드로 이동합니다.
      const next = await changePasswordAction(prev, formData);
      if (next.status === "success") {
        toast.success(next.message);
        router.replace("/");
        // 서버 컴포넌트가 바뀐 로그인 상태를 다시 읽게 합니다.
        router.refresh();
      }
      return next;
    },
    { status: "idle" },
  );

  const errors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form action={action} noValidate>
      <FieldGroup>
        <FormErrorAlert message={state.status === "error" ? state.formError : undefined} />
        {FIELDS.map((f) => (
          <Field key={f.name} data-invalid={Boolean(errors[f.name]?.length)}>
            <FieldLabel htmlFor={idOf(f.name)}>{f.label}</FieldLabel>
            <Input
              id={idOf(f.name)}
              name={f.name}
              type="password"
              autoComplete={f.autoComplete}
              {...fieldA11y(idOf(f.name), Boolean(errors[f.name]?.length), {
                described: "hint" in f,
              })}
            />
            {"hint" in f && <FieldDescription id={descriptionIdOf(idOf(f.name))}>{f.hint}</FieldDescription>}
            <FieldError id={errorIdOf(idOf(f.name))} errors={errors[f.name]?.map((message) => ({ message }))} />
          </Field>
        ))}
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          비밀번호 바꾸기
        </Button>
      </FieldGroup>
    </form>
  );
}
