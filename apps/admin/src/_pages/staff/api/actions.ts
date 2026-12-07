// 직원 관리의 서버 액션(등록·수정·퇴사/복직). 관리자만 할 수 있고, 바뀐 것은 변경 이력에 남깁니다.
"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { recordAudit } from "@/server/audit/data";
import { getCurrentUser } from "@/server/auth/current-user";
import type { AuditAction } from "@/entities/audit";
import { canManageOrganization, ROLE_LABELS, type UserInput } from "@/entities/user";
import { passwordSchema, userInputSchema } from "@/entities/user/index.server";
import type { User } from "@/entities/user";
import {
  editConflictMessage,
  formDataToObject,
  formError,
  parseVersion,
  STALE_FORM_MESSAGE,
  type ActionResult,
  type FormState,
} from "@/shared/lib/form";
import type { UserSaveError } from "@/server/users/repository";
import { createUser, setUserActive, updateUser } from "@/server/users/data";

// 권한이 없을 때 보여 줄 안내.
const FORBIDDEN = "직원은 관리자만 관리할 수 있습니다.";

// 저장 실패 이유별 안내 문구.
const ERROR_MESSAGES: Record<UserSaveError, string> = {
  "not-found": "직원을 찾을 수 없습니다. 목록을 새로고침해주세요.",
  "duplicate-email": "다른 직원이 이미 쓰는 이메일입니다.",
  "cafe-unavailable": "운영 중인 매장을 소속 매장으로 선택해주세요.",
  self: "자기 자신의 역할은 바꾸거나 퇴사 처리할 수 없습니다.",
  "last-admin": "재직 중인 관리자가 한 명은 있어야 합니다.",
  changed: editConflictMessage("이 직원 정보를"),
};

// 필드와 연결되는 오류는 그 필드 아래에 보여 줍니다.
const FIELD_OF: Partial<Record<UserSaveError, string>> = {
  "duplicate-email": "email",
  "cafe-unavailable": "cafeId",
  self: "role",
  "last-admin": "role",
};

// 직원 목록은 사이드바의 계정 전환에도 쓰이므로 화면 전체를 다시 가져옵니다.
const revalidate = () => revalidatePath("/", "layout");

// 등록과 수정이 공유하는 처리. passwordRequired가 true면 비밀번호가 필수입니다(등록).
async function submitUserForm(
  formData: FormData,
  action: AuditAction,
  passwordRequired: boolean,
  save: (
    input: UserInput,
    actor: User,
    values: Record<string, string | string[]>,
    passwordHash?: string,
  ) => Promise<User | UserSaveError | "stale">,
  done: (name: string) => string,
): Promise<FormState> {
  // 비밀번호 칸: 등록할 때는 필수, 수정할 때는 비우면 그대로 둡니다. 실패해도 비밀번호는 폼에 되돌려 보내지 않습니다.
  // 비밀번호는 다른 값과 분리해 둡니다(실패해도 폼에 되돌려 보내지 않음).
  const { password = "", ...values } = formDataToObject(formData);
  const actor = await getCurrentUser();
  if (!canManageOrganization(actor)) return formError(values, FORBIDDEN);

  const parsed = userInputSchema.safeParse(values);
  // 등록할 때는 필수, 수정할 때는 입력했을 때만 검증합니다.
  const pw =
    passwordRequired || password !== ""
      ? passwordSchema.safeParse(password)
      : ({ success: true, data: undefined } as const);
  // 직원 입력과 비밀번호 오류를 칸별로 합쳐 돌려줍니다.
  if (!parsed.success || !pw.success) {
    const fieldErrors = {
      ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
      ...(pw.success ? {} : { password: z.flattenError(pw.error).formErrors }),
    };
    return { status: "error", fieldErrors, values };
  }

  // 비밀번호는 해시로 바꿔 저장합니다.
  const passwordHash = pw.data ? await hash(pw.data, 10) : undefined;
  const result = await save(parsed.data, actor, values, passwordHash);
  if (result === "stale") return formError(values, STALE_FORM_MESSAGE);
  // 목록은 바뀐 내용으로 다시 받고, 열린 폼은 입력을 그대로 둔 채 알립니다.
  // 다른 직원이 먼저 바꿨으면 목록을 새로 받게 합니다.
  if (result === "changed") revalidate();
  if (typeof result === "string") {
    // 칸과 연결된 오류(이메일 중복 등)는 그 칸에 붙입니다.
    const field = FIELD_OF[result];
    return field
      ? { status: "error", fieldErrors: { [field]: [ERROR_MESSAGES[result]] }, values }
      : formError(values, ERROR_MESSAGES[result]);
  }

  await recordAudit(actor, {
    action,
    targetName: result.name,
    cafeId: result.cafeId,
    // 비밀번호는 값을 남기지 않고 재설정했다는 사실만 남깁니다.
    detail: [
      `역할 ${ROLE_LABELS[result.role]}`,
      action === "staff.update" && passwordHash ? "임시 비밀번호 재설정" : undefined,
    ]
      .filter(Boolean)
      .join(", "),
  });
  revalidate();
  return { status: "success", message: done(result.name) };
}

export async function createUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return submitUserForm(
    formData,
    "staff.create",
    true,
    (input, _actor, _values, passwordHash) => createUser(input, passwordHash!),
    (name) => `'${name}' 직원을 등록했습니다.`,
  );
}

export async function updateUserAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return submitUserForm(
    formData,
    "staff.update",
    false,
    async (input, actor, values, passwordHash) => {
      // 폼을 연 시점의 버전과 같을 때만 저장합니다(낙관적 잠금).
      const version = parseVersion(values);
      return version === null ? "stale" : updateUser(id, input, actor.id, version, passwordHash);
    },
    (name) => `'${name}' 정보를 수정했습니다.`,
  );
}

export async function setUserActiveAction(id: string, active: boolean): Promise<ActionResult> {
  const actor = await getCurrentUser();
  if (!canManageOrganization(actor)) return { ok: false, message: FORBIDDEN };
  // 자기 자신은 퇴사 처리할 수 없고 마지막 관리자도 막힙니다.
  const result = await setUserActive(id, active, actor.id);
  if (typeof result === "string") return { ok: false, message: ERROR_MESSAGES[result] };
  await recordAudit(actor, {
    action: active ? "staff.reactivate" : "staff.deactivate",
    targetName: result.name,
    cafeId: result.cafeId,
  });
  revalidate();
  return {
    ok: true,
    message: active ? `'${result.name}' 직원을 복직 처리했습니다.` : `'${result.name}' 직원을 퇴사 처리했습니다.`,
  };
}
