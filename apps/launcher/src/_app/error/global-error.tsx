// 레이아웃까지 실패했을 때의 화면이라 클라이언트 컴포넌트입니다.
"use client";

import { ErrorNotice } from "@/shared/ui/error-notice";

import "../styles/globals.css";

// 루트 레이아웃까지 실패했을 때의 화면. 레이아웃을 대신하므로 html·body를 직접 그립니다.
export function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-muted/40">
        {/* 레이아웃의 metadata가 없으므로 제목을 직접 둡니다(React 19가 head로 옮겨 줌). */}
        <title>보드게임 카페 키오스크</title>
        <ErrorNotice error={error} retry={retry} />
      </body>
    </html>
  );
}
