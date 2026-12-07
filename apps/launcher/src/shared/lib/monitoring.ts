// 키오스크의 오류 모니터링(Sentry) 설정입니다. 개인정보를 모으지 않는 규칙은 @avocado/monitoring에 모았습니다.
import { createMonitoring } from "@avocado/monitoring/client";
import { createSentryOptions } from "@avocado/monitoring/options";

// NEXT_PUBLIC_SENTRY_DSN이 없으면(로컬·테스트·DSN 등록 전) 아무것도 보내지 않습니다. 서버·브라우저가 함께 씁니다.
export const sentryOptions = createSentryOptions({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, service: "launcher" });

// 브라우저용: 첫 화면 뒤 Sentry를 늦게 받는 함수와, 오류 화면이 부르는 보고 함수
export const { initMonitoring, captureException } = createMonitoring(sentryOptions);
