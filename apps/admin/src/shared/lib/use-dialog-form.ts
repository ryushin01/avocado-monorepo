"use client";

import { useActionState } from "react";
import { toast } from "sonner";

import type { FormState } from "./form";

// attempt: 제출할 때마다 입력 칸을 다시 마운트해 실패 시 입력값(defaultValue)을
// 복원합니다(React는 폼 액션이 끝나면 칸을 처음 값으로 되돌립니다). 별도 useState로 두면
// await 이후 setState가 액션 결과와 따로 커밋되므로, 반드시 액션 상태 안에 함께 둡니다.
type DialogFormState = FormState & { attempt: number };

const INITIAL: DialogFormState = { status: "idle", attempt: 0 };

type FormValues = Record<string, string | string[]>;

// 대화상자 안의 폼을 서버 액션으로 제출합니다. 성공하면 onSuccess(보통 창 닫기) 후 알림을 띄우고, 실패하면 입력값과 오류를 돌려줍니다.
export function useDialogForm(
  action: (prev: FormState, formData: FormData) => Promise<FormState>,
  { defaults, onSuccess }: { defaults: FormValues; onSuccess: () => void },
) {
  const [state, formAction, pending] = useActionState(
    async (prev: DialogFormState, formData: FormData): Promise<DialogFormState> => {
      // 서버 액션을 실행합니다.
      const result = await action(prev, formData);
      // 제출할 때마다 시도 횟수를 올려 입력 칸을 다시 그리게 합니다.
      const attempt = prev.attempt + 1;
      // 성공하면 창을 닫고 알림을 띄우고 폼을 처음 상태로 돌립니다.
      if (result.status === "success") {
        onSuccess();
        toast.success(result.message);
        return { status: "idle", attempt };
      }
      // 실패하면 서버가 돌려준 입력값과 오류를 그대로 보여 줍니다.
      return { ...result, attempt };
    },
    INITIAL,
  );

  // 칸별 오류 목록.
  const errors = state.status === "error" ? state.fieldErrors : {};
  // 실패한 뒤에는 서버가 돌려준 값을, 아니면 기본값을 보여 줍니다.
  const values = state.status === "error" ? state.values : defaults;

  return {
    formAction,
    pending,
    // 입력 칸 묶음(`<Fragment key>`)의 key로 씁니다. form 전체에 주지 않습니다: 폼 오류 영역(FormErrorAlert)과 버튼 줄이 제출해도 남아야
    // 바뀐 오류가 화면 낭독기에 읽히고 제출 버튼의 초점도 남습니다.
    formKey: state.attempt,
    formError: state.status === "error" ? state.formError : undefined,
    text(name: string) {
      // 한 값만 읽을 때(배열이면 첫 값).
      const v = values[name];
      return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
    },
    list(name: string) {
      // 여러 값(체크박스)을 읽을 때.
      const v = values[name];
      return Array.isArray(v) ? v : v ? [v] : [];
    },
    invalid(name: string) {
      return Boolean(errors[name]?.length);
    },
    // FieldError의 errors prop 형태.
    errors(name: string) {
      return errors[name]?.map((message) => ({ message }));
    },
  };
}

// useDialogForm이 돌려주는 폼 상태. 공용 입력 칸이 받습니다.
export type DialogForm = ReturnType<typeof useDialogForm>;
