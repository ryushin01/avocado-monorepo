// 지금 화면이 모바일 너비(768px 미만)인지 알려 주는 훅입니다.
// shadcn 원본의 useEffect + useState 대신 useSyncExternalStore로 다시 써서 React lint 규칙을 지킵니다.
import * as React from "react";

// 이 너비부터 데스크톱으로 봅니다(Tailwind의 md와 같음).
const MOBILE_BREAKPOINT = 768;
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

// 화면 너비가 경계를 넘을 때 React에 알리도록 구독합니다. 해제 함수를 돌려줍니다.
function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

// 브라우저에서는 지금 값을 읽고, 서버(그리고 하이드레이션 첫 렌더링)에서는 false로 봅니다.
export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
