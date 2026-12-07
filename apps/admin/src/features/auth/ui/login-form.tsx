"use client";

import { Loader2, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { type FormEvent, useState, useSyncExternalStore, useTransition } from "react";

import { Button } from "@avocado/ui/components/button";
import { Field, FieldGroup, FieldLabel } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";

import { FormErrorAlert } from "@/shared/ui/form-error-alert";

const subscribeNothing = () => () => {};

export function LoginForm({ callbackUrl, initialError }: { callbackUrl: string; initialError?: string }) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, startTransition] = useTransition();
  // 브라우저에서 화면이 살아난 뒤에만 로그인 버튼을 누를 수 있게 합니다.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      // 이메일·비밀번호로 로그인하고 결과를 받습니다.
      const result = await signIn("credentials", {
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
        redirect: false,
      });
      if (!result || result.error) {
        setError(
          result?.error === "locked"
            ? "로그인을 5번 잘못해 15분 동안 잠겼습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요."
            : "이메일 또는 비밀번호가 맞지 않거나, 사용할 수 없는 계정입니다.",
        );
        return;
      }
      // 성공하면 가려던 주소로 이동합니다.
      router.replace(callbackUrl);
      router.refresh();
    });
  };

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormErrorAlert message={error} />
        <Field>
          <FieldLabel htmlFor="login-email">이메일</FieldLabel>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <Input id="login-email" name="email" type="email" autoComplete="username" required autoFocus />
        </Field>
        <Field>
          <FieldLabel htmlFor="login-password">비밀번호</FieldLabel>
          <Input id="login-password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" disabled={pending || !hydrated}>
          {pending ? <Loader2 className="animate-spin" /> : <LogIn />}
          로그인
        </Button>
      </FieldGroup>
    </form>
  );
}
