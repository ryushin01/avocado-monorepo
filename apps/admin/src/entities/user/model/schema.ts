import { z } from "zod";

import { ROLES } from "./roles";

// 직원 등록·수정 폼의 입력 검증.
export const userInputSchema = z
  .object({
    name: z
      .string({ error: "이름을 입력해주세요." })
      .trim()
      .min(1, "이름을 입력해주세요.")
      .max(30, "이름은 30자 이하여야 합니다."),
    // 앞뒤 공백을 지우고 소문자로 맞춘 뒤 형식을 검사합니다.
    email: z
      .string({ error: "이메일을 입력해주세요." })
      .trim()
      .toLowerCase()
      .max(100, "이메일은 100자 이하여야 합니다.")
      .pipe(z.email({ error: "이메일 형식이 올바르지 않습니다." })),
    role: z.enum(ROLES, { error: "역할을 선택해주세요." }),
    // 관리자는 모든 매장을 관리하므로 소속 매장이 없습니다(관리자면 비웁니다).
    cafeId: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  })
  // 관리자면 소속 매장을 비웁니다.
  .transform((v) => (v.role === "admin" ? { ...v, cafeId: undefined } : v))
  // 스태프는 소속 매장이 꼭 있어야 합니다.
  .refine((v) => v.role === "admin" || v.cafeId, {
    path: ["cafeId"],
    message: "스태프는 소속 매장을 선택해주세요.",
  });

export type UserInput = z.infer<typeof userInputSchema>;

// 새 비밀번호. 등록할 때는 필수, 수정할 때는 비우면 그대로 둡니다. bcrypt는 72바이트까지만 씁니다.
export const passwordSchema = z
  .string({ error: "비밀번호를 입력해주세요." })
  .min(1, "비밀번호를 입력해주세요.")
  .min(8, "비밀번호는 8자 이상이어야 합니다.")
  .max(72, "비밀번호는 72자 이하여야 합니다.");

// 본인 비밀번호 변경 폼의 입력 검증.
export const changePasswordSchema = z
  .object({
    current: z.string({ error: "지금 비밀번호를 입력해주세요." }).min(1, "지금 비밀번호를 입력해주세요."),
    next: passwordSchema,
    confirm: z.string({ error: "새 비밀번호를 한 번 더 입력해주세요." }),
  })
  // 새 비밀번호 확인 칸이 같아야 합니다.
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "새 비밀번호가 서로 다릅니다." })
  // 지금 비밀번호와 같은 값으로는 바꿀 수 없습니다.
  .refine((v) => v.next !== v.current, { path: ["next"], message: "지금 비밀번호와 다른 비밀번호를 정해주세요." });
