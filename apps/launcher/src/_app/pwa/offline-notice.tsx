// 브라우저의 연결 상태를 읽으므로 클라이언트 컴포넌트입니다.
"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

import { Alert, AlertDescription, AlertTitle } from "@avocado/ui/components/alert";

// 인터넷이 끊기면 화면 맨 위에 붙는 안내 띠입니다. role="alert" 영역은 늘 그려 두고(평소 sr-only) 내용만 바꿔,
// 끊기는 순간 화면 낭독기가 바로 읽게 합니다.
export function OfflineNotice() {
  // Next.js가 브라우저의 online·offline 이벤트를 구독해 알려 줍니다.
  const offline = useOffline();
  return (
    <Alert
      variant="destructive"
      className={
        offline ? "sticky top-0 z-50 rounded-none border-x-0 border-t-0 p-4 shadow-sm *:[svg]:size-6" : "sr-only"
      }
    >
      {offline && (
        <>
          <WifiOff aria-hidden />
          <AlertTitle className="text-base">인터넷 연결이 끊겼습니다</AlertTitle>
          <AlertDescription>다시 연결되면 하던 일을 이어서 진행합니다. 계속되면 직원에게 알려주세요.</AlertDescription>
        </>
      )}
    </Alert>
  );
}
