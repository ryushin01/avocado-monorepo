// 화면 오류는 다시 시도 버튼이 있어 클라이언트 컴포넌트입니다.
"use client";

import { ErrorNotice } from "@/shared/ui/error-notice";
import { IdleReturn } from "@/shared/ui/idle-return";

// 키오스크 화면 오류. 오류 보고(Sentry)는 ErrorNotice가 맡습니다.
export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      {/* 손님이 그대로 두고 떠나도 키오스크가 오류 화면에 머물지 않게 30초 뒤 처음 화면으로 돌아갈지 묻습니다. */}
      <IdleReturn seconds={30} />
      <ErrorNotice error={error} retry={retry} />
    </>
  );
}
