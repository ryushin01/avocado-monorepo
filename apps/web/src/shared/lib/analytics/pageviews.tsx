// 화면 이동 보고는 브라우저에서만 하므로 클라이언트 컴포넌트입니다.
"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { track } from "./analytics";

// 화면 안에서 주소만 바뀌는 이동(App Router 링크)도 페이지 보기로 셉니다. 분석 SDK는 작은 slim 빌드라
// 주소 바뀜을 스스로 보지 않으므로 여기서 보냅니다. 첫 화면은 SDK가 보냅니다.
export function Pageviews() {
  const pathname = usePathname();
  // 첫 실행인지 기억합니다(렌더링 사이에 값이 남는 ref).
  const first = useRef(true);
  // 화면 안에서 주소가 바뀔 때마다 방문 통계에 페이지 보기를 보냅니다.
  useEffect(() => {
    // 첫 화면은 SDK가 이미 보냈으므로 건너뜁니다.
    if (first.current) {
      first.current = false;
      return;
    }
    // 주소(pathname)가 바뀔 때마다 한 번씩 보냅니다.
    track("$pageview", {});
  }, [pathname]);
  return null;
}
