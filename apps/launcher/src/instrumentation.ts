// 서버가 켜질 때 Next.js가 실행하는 파일입니다. 서버 오류를 로그와 Sentry로 보냅니다.
import { createRequestErrorHandler, registerServerMonitoring } from "@avocado/monitoring/server";

import { sentryOptions } from "@/shared/lib/monitoring";

// 서버 Sentry를 켜고, 로거(logError)가 Sentry에도 보내게 잇습니다.
export function register() {
  registerServerMonitoring(sentryOptions);
}

// 요청 처리 중 난 오류를 받는 Next.js 처리기. 헤더·쿼리 없이 경로만 남깁니다.
export const onRequestError = createRequestErrorHandler("launcher");
