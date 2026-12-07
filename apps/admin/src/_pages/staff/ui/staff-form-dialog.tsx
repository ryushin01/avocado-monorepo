"use client";

import { Fragment, type ReactElement, useState } from "react";

import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import { useDialogForm } from "@/shared/lib/use-dialog-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@avocado/ui/components/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@avocado/ui/components/select";
import { ROLE_LABELS, ROLES, type Role, type User } from "@/entities/user";
import type { FormState } from "@/shared/lib/form";
import { FormTextField } from "@/shared/ui/form-text-field";
import { DialogFormFooter } from "@/shared/ui/dialog-form-footer";
import { descriptionIdOf, errorIdOf, fieldA11y } from "@/shared/lib/field-a11y";

// 소속 매장 선택지(값과 화면에 보일 이름).
export type CafeOption = { value: string; label: string };

// 역할 선택지(값과 화면에 보일 이름).
const ROLE_ITEMS = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

function toFormValues(user?: User) {
  return {
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "staff",
    cafeId: user?.cafeId ?? "",
  };
}

// 직원 등록·수정이 함께 쓰는 창. 열려 있는 동안만 안쪽 폼을 그립니다.
export function StaffFormDialog({
  title,
  description,
  submitLabel,
  user,
  cafes,
  lockRole = false,
  action,
  open,
  onOpenChange,
  trigger,
}: {
  title: string;
  description: string;
  submitLabel: string;
  // 수정할 직원. 없으면 빈 폼(등록)입니다.
  user?: User;
  // 소속 매장으로 고를 수 있는 매장(운영 중)입니다.
  cafes: CafeOption[];
  // 자기 자신을 수정할 때는 역할을 바꿀 수 없습니다.
  lockRole?: boolean;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactElement;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-md">
        {/* 창을 열 때마다 새로 마운트되어 그때의 값·버전으로 시작합니다. */}
        <StaffForm
          title={title}
          description={description}
          submitLabel={submitLabel}
          user={user}
          cafes={cafes}
          lockRole={lockRole}
          action={action}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function StaffForm({
  title,
  description,
  submitLabel,
  user: latest,
  cafes,
  lockRole,
  action,
  onSaved,
}: {
  title: string;
  description: string;
  submitLabel: string;
  user?: User;
  cafes: CafeOption[];
  lockRole: boolean;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  onSaved: () => void;
}) {
  // 창을 연 시점의 값. 열려 있는 동안 화면이 다시 받아져도 이 값과 버전을 쓰고,
  // 그사이 다른 직원이 고쳤다면 저장할 때 서버가 버전으로 알아채 덮어쓰지 않습니다.
  const [user] = useState(latest);
  const form = useDialogForm(action, {
    defaults: toFormValues(user),
    onSuccess: onSaved,
  });

  return (
    <form action={form.formAction} noValidate>
      {user && <input type="hidden" name="version" value={user.version} />}
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <StaffFields form={form} cafes={cafes} lockRole={lockRole} isNew={!user} />
      <DialogFormFooter submitLabel={submitLabel} pending={form.pending} />
    </form>
  );
}

// 입력 칸 묶음. 역할이 스태프일 때만 소속 매장을 고릅니다.
function StaffFields({
  form,
  cafes,
  lockRole,
  isNew,
}: {
  form: ReturnType<typeof useDialogForm>;
  cafes: CafeOption[];
  lockRole: boolean;
  // 등록이면 초기 비밀번호가 필수입니다.
  isNew: boolean;
}) {
  // form이 다시 마운트될 때(제출 후) 역할 선택도 입력값으로 되돌립니다.
  const [role, setRole] = useState<Role>(form.text("role") === "admin" ? "admin" : "staff");

  const textField = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <FormTextField formState={form} idPrefix="staff" name={name} label={label} {...props} />
  );

  return (
    <FieldGroup className="py-4">
      <FormErrorAlert message={form.formError} />
      {/* 실패하면 입력 칸만 다시 그려 입력값을 되살립니다. 폼 오류 영역과 버튼 줄은 그대로 두어 바뀐 오류가 읽히고 제출 버튼의 초점도 남습니다. */}
      <Fragment key={form.formKey}>
        {textField("name", "이름")}
        {textField("email", "이메일", { type: "email", inputMode: "email" })}
        {/* 비밀번호는 실패해도 되돌려 채우지 않습니다. */}
        <Field data-invalid={form.invalid("password")}>
          <FieldLabel htmlFor="staff-password">{isNew ? "초기 비밀번호" : "임시 비밀번호 (재설정할 때만)"}</FieldLabel>
          <Input
            id="staff-password"
            name="password"
            type="password"
            autoComplete="new-password"
            {...fieldA11y("staff-password", form.invalid("password"), { described: true })}
          />
          <FieldDescription id={descriptionIdOf("staff-password")}>
            {isNew
              ? "8자 이상. 직원에게 따로 알려주세요. 직원은 처음 로그인할 때 본인 비밀번호로 바꿉니다."
              : "비밀번호를 잊은 직원에게 임시 비밀번호를 정해 줍니다. 직원은 다음 로그인 때 바꿔야 합니다. 비워 두면 그대로 둡니다."}
          </FieldDescription>
          <FieldError id={errorIdOf("staff-password")} errors={form.errors("password")} />
        </Field>
        <Field data-invalid={form.invalid("role")}>
          <FieldLabel htmlFor="staff-role">역할</FieldLabel>
          <Select
            name="role"
            items={ROLE_ITEMS}
            value={role}
            onValueChange={(v) => setRole(v === "admin" ? "admin" : "staff")}
            disabled={lockRole}
          >
            <SelectTrigger
              id="staff-role"
              className="w-full"
              {...fieldA11y("staff-role", form.invalid("role"), { described: true })}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLE_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* 비활성 Select는 값을 보내지 않으므로 숨은 값으로 보냅니다. */}
          {lockRole && <input type="hidden" name="role" value={role} />}
          <FieldDescription id={descriptionIdOf("staff-role")}>
            {lockRole
              ? "자기 자신의 역할은 바꿀 수 없습니다."
              : "관리자는 모든 매장을, 스태프는 소속 매장만 관리합니다."}
          </FieldDescription>
          <FieldError id={errorIdOf("staff-role")} errors={form.errors("role")} />
        </Field>
        {role === "staff" && (
          <Field data-invalid={form.invalid("cafeId")}>
            <FieldLabel htmlFor="staff-cafe">소속 매장</FieldLabel>
            <Select name="cafeId" items={cafes} defaultValue={form.text("cafeId") || null}>
              <SelectTrigger id="staff-cafe" className="w-full" {...fieldA11y("staff-cafe", form.invalid("cafeId"))}>
                <SelectValue placeholder="매장 선택" />
              </SelectTrigger>
              <SelectContent>
                {cafes.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError id={errorIdOf("staff-cafe")} errors={form.errors("cafeId")} />
          </Field>
        )}
      </Fragment>
    </FieldGroup>
  );
}
