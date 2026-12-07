// 서버 쪽 오류 모니터링입니다. 각 앱의 instrumentation.ts가 서버가 켜질 때 부릅니다.
import * as Sentry from "@sentry/nextjs";

import { logRequestError, reportErrorsTo } from "@avocado/logger";

import type { SentryOptions } from "./options";

// 같은 오류를 다시 보내기까지의 간격(10분). 반복되는 오류가 한도를 다 쓰지 않게 합니다.
const REPEAT_INTERVAL_MS = 10 * 60_000;

// 서버용 Sentry를 켜고, 로거의 logError가 Sentry에도 보내도록 이어 줍니다. now는 테스트에서 시각을 바꿔 끼우려고 받습니다.
export function registerServerMonitoring(options: SentryOptions, now: () => number = Date.now) {
  Sentry.init(options);
  // DSN이 없으면 로그만 남깁니다.
  if (!options.enabled) return;
  // 서비스·사건 이름별로 마지막으로 보낸 시각을 기억합니다.
  const lastSent = new Map<string, number>();
  reportErrorsTo(({ service, event, error, fields }) => {
    // 요청 오류는 아래 onRequestError 처리기가 이미 보내므로 겹쳐 보내지 않습니다.
    if (event === "request_error") return;
    const key = `${service}:${event}`;
    const last = lastSent.get(key);
    // 10분 안에 같은 사건을 보냈으면 건너뜁니다.
    if (last !== undefined && now() - last < REPEAT_INTERVAL_MS) return;
    lastSent.set(key, now());
    // 이 보고에만 태그·문맥을 붙이도록 범위(scope)를 따로 엽니다.
    Sentry.withScope((scope) => {
      scope.setTag("event", event);
      scope.setContext("log", fields);
      // 오류 객체가 있으면 예외로, 없으면 메시지로 보냅니다.
      if (error) Sentry.captureException(error);
      else Sentry.captureMessage(event, "error");
    });
  });
}

// Sentry.captureRequestError의 인자 타입을 그대로 빌려 씁니다.
type RequestErrorArgs = Parameters<typeof Sentry.captureRequestError>;

// Next.js의 onRequestError로 넘길 처리기를 만듭니다. 로그를 남기고 Sentry에도 보냅니다.
export function createRequestErrorHandler(service: string) {
  return (error: RequestErrorArgs[0], request: RequestErrorArgs[1], context: RequestErrorArgs[2]) => {
    logRequestError(service, error, request, context);
    Sentry.captureRequestError(error, request, context);
  };
}
