// 화면 오류는 다시 시도 버튼이 있어 클라이언트 컴포넌트입니다.
"use client";

import { PageHeader } from "@/widgets/site-header";
import { ErrorNotice } from "@/shared/ui/error-notice";

// 홍보 사이트 화면 오류. 오류 보고(Sentry)는 ErrorNotice가 맡습니다.
export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  // 머리글은 남겨 두어 다른 곳으로 이동할 수 있게 합니다.
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-8">
      <PageHeader title="ERROR" />
      <ErrorNotice error={error} retry={retry} />
    </div>
  );
}
