// 웹 바이탈 보고는 브라우저에서만 하므로 클라이언트 컴포넌트입니다.
"use client";

import { useReportWebVitals } from "next/web-vitals";

import { toVitalEvent } from "@/shared/config";

import { track } from "./analytics";

// 페이지 속도 지표(LCP·CLS·INP 등)를 방문 통계로 보냅니다. 화면에는 아무것도 그리지 않습니다.
export function WebVitals() {
  // 주소의 쿼리 문자열은 지우고 경로만 보냅니다.
  useReportWebVitals((metric) => track("web_vitals", toVitalEvent(metric, window.location.pathname)));
  return null;
}
