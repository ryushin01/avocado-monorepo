// 현장 대기 화면(서버 컴포넌트): 지금 기다리는 팀 수와 대기 흐름
import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@avocado/ui/components/skeleton";
import { cn } from "@avocado/ui/lib/utils";

import { ConnectionError } from "@/shared/ui/connection-error";
import { IdleReturn } from "@/shared/ui/idle-return";
import { KIOSK_GUTTER, KioskHeader, KioskTitle } from "@/shared/ui/kiosk-header";
import { WaitlistFlow } from "./waitlist-flow";
import { fetchWaitlist } from "@/shared/api/index.server";

// 탭 제목
export const metadata: Metadata = { title: "대기 등록" };

// 화면 틀은 바로 그리고, 팀 수(백오피스 호출)만 Suspense로 따로 받습니다.
export default function WaitlistPage() {
  return (
    <>
      <KioskHeader current="waitlist" />
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "grid w-full flex-1 content-start gap-10 pt-4 pb-16 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:grid-cols-[1fr_1.15fr]",
          KIOSK_GUTTER,
        )}
      >
        {/* 90초 동안 손대지 않으면 처음 화면으로 돌아갈지 묻습니다. */}
        <IdleReturn />
        <div className="flex flex-col gap-8">
          <KioskTitle label="Waitlist" serif="현장" sans="대기" />
          {/* 팀 수를 받는 동안 자리를 잡아 둡니다. */}
          <Suspense fallback={<Skeleton className="h-8 w-64" />}>
            <WaitingTeams />
          </Suspense>
        </div>
        <WaitlistFlow />
      </main>
    </>
  );
}

// 백오피스에서 지금 기다리는 팀 수를 읽어 보여 줍니다. 실패하면 연결 오류 안내입니다.
async function WaitingTeams() {
  // 지금 줄 서 있는 팀 수를 읽습니다.
  const result = await fetchWaitlist();
  if (!result.ok) return <ConnectionError reason={result.reason} />;
  return (
    <p className="text-xl text-muted-foreground tabular-nums">
      지금 <strong className="text-5xl font-normal text-foreground">{result.data.waitingTeams}</strong>팀이 기다리고
      있습니다.
    </p>
  );
}
