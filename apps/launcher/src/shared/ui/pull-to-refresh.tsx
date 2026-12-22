// 당겨서 새로 고침(터치)과 같은 일을 하는 "새로 고침" 버튼입니다. 머리글(KioskHeader)이 데이터를 보여 주는
// 화면(처음 화면·게임 둘러보기)에만 둡니다. 예약 확인·대기 등록처럼 입력하는 화면에는 두지 않습니다.
"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { notifyDataChanged } from "@avocado/ui/static-demo/data-version";

import { isStaticDemo } from "@/shared/config";
import { createPullTracker, PULL_THRESHOLD } from "@/shared/lib/pull-to-refresh";

// 진행 표시가 눈에 보이도록 유지하는 최소 시간
const MIN_BUSY_MS = 600;

const MESSAGES = {
  idle: "",
  busy: "새로 고치는 중…",
  done: "최신 정보로 새로 고쳤습니다.",
  offline: "인터넷에 연결되지 않아 새로 고치지 못했습니다. 연결되면 다시 시도해 주세요.",
} as const;

export function PullToRefresh() {
  const router = useRouter();
  // router.refresh()가 서버 컴포넌트를 다시 받는 동안 pending이 참입니다.
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<keyof typeof MESSAGES>("idle");
  const [pull, setPull] = useState(0);
  const busy = state === "busy" || pending;

  const refresh = () => {
    // 진행 중에 다시 당기거나 눌러도 한 번만 처리합니다.
    if (busy) return;
    // 정적 데모는 브라우저 안 데이터를 읽어 오프라인에서도 되고, 서버 모드는 연결이 있어야 합니다.
    if (!isStaticDemo() && !navigator.onLine) return setState("offline");
    setState("busy");
    startTransition(() => {
      // 서버 컴포넌트만 다시 그리므로 필터(주소 쿼리)와 화면 상태는 그대로 남습니다.
      if (isStaticDemo()) notifyDataChanged();
      else router.refresh();
    });
    setTimeout(() => setState("done"), MIN_BUSY_MS);
  };
  const onRefresh = useEffectEvent(refresh);

  // 화면 전체(문서 스크롤)에서 터치 당김을 받습니다.
  useEffect(() => {
    const tracker = createPullTracker({ atTop: () => window.scrollY <= 0, onPull: setPull, onRefresh });
    const listeners = new AbortController();
    // 스크롤을 막지 않으므로 passive. 브라우저 기본 당김 새로 고침은 globals.css의 overscroll-behavior로 끕니다.
    const options = { passive: true, signal: listeners.signal };
    window.addEventListener("touchstart", (e) => tracker.start(e.touches[0]?.clientY ?? 0, e.touches.length), options);
    window.addEventListener("touchmove", (e) => tracker.move(e.touches[0]?.clientY ?? 0), options);
    window.addEventListener("touchend", tracker.end, options);
    window.addEventListener("touchcancel", tracker.end, options);
    return () => listeners.abort();
  }, []);

  // 새로 고치는 동안에는 임계 위치에 머뭅니다.
  const offset = busy ? PULL_THRESHOLD : pull;
  // cn(tailwind-merge)을 쓰면 이 클라이언트 묶음에 딸려 와 번들이 커지므로 글자로 잇습니다.
  const icon = busy ? "size-5 animate-spin motion-reduce:animate-none" : "size-5";
  return (
    <>
      {/* 당김을 쓸 수 없는 키보드·화면 낭독기 사용자를 위한 같은 동작의 버튼(44px) */}
      <button
        type="button"
        aria-label="새로 고침"
        onClick={refresh}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-[5px] outline-none transition-opacity duration-300 hover:opacity-60 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <RefreshCw aria-hidden strokeWidth={1} className={icon} />
      </button>
      {/* 새로 고침 중·끝남을 화면 낭독기에 알립니다. */}
      <span role="status" className="sr-only">
        {busy ? MESSAGES.busy : MESSAGES[state]}
      </span>
      {/* 당김 진행 표시(장식). 화면 맨 위 가운데에서 당긴 만큼 내려옵니다. 머리글의 등장 모션(transform)이
          position: fixed의 기준을 바꾸므로 body에 직접 그리고, 당기거나 새로 고치는 동안에만 둡니다. */}
      {offset > 0 &&
        createPortal(
          <span
            aria-hidden
            data-pull-indicator={busy ? "refreshing" : "pulling"}
            style={{
              position: "fixed",
              top: 0,
              left: "50%",
              zIndex: 40,
              display: "grid",
              placeItems: "center",
              width: 44,
              height: 44,
              borderRadius: "50%",
              border: "1px solid var(--input)",
              background: "var(--popover)",
              pointerEvents: "none",
              opacity: Math.min(1, offset / PULL_THRESHOLD),
              transform: `translate(-50%, ${offset - 44}px)`,
            }}
          >
            <RefreshCw strokeWidth={1} className={icon} />
          </span>,
          document.body,
        )}
    </>
  );
}
