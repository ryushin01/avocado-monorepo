// 세 앱이 함께 쓰는 Sentry 설정입니다. 개인정보를 모으지 않는 규칙을 이 파일 한곳에 모았습니다.
import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

import { redactSecrets } from "@avocado/logger";

// DSN(보낼 주소)이 없으면 enabled가 false라 아무것도 보내지 않습니다(로컬·테스트·DSN 등록 전).
export function createSentryOptions({ dsn, service }: { dsn: string | undefined; service: string }) {
  return {
    dsn,
    enabled: Boolean(dsn),
    // 성능 추적은 쓰지 않습니다(오류만 모음).
    tracesSampleRate: 0,
    // 어느 앱에서 난 오류인지 태그로 붙입니다.
    initialScope: { tags: { service } },
    // 사용자 정보·쿠키·헤더·요청 본문·쿼리·스택 변수 값을 모으지 않습니다.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    // 보내기 직전·기록을 남기기 직전에 한 번 더 지웁니다.
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  };
}

// 위 함수가 돌려주는 설정 객체의 타입(앱 코드가 그대로 받아 씀)
export type SentryOptions = ReturnType<typeof createSentryOptions>;

// 보내기 전에 이벤트에서 개인정보가 들어 있을 수 있는 곳을 지웁니다.
export function scrubEvent(event: ErrorEvent) {
  // 함수 인자 값이 붙는 추가 정보를 지웁니다.
  if (event.extra) {
    delete event.extra.arguments;
    delete event.extra.__serialized__;
  }
  // 요청 주소의 쿼리·해시를 떼고, 쿠키·헤더·본문을 지웁니다.
  if (event.request) {
    if (event.request.url) event.request.url = event.request.url.split(/[?#]/)[0];
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.data;
  }
  // 사용자 정보는 통째로 지웁니다.
  delete event.user;
  // 이벤트에 딸린 기록(빵부스러기)도 같은 규칙으로 걸러 냅니다. null이 된 기록은 flatMap이 빼 줍니다.
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.flatMap((b) => scrubBreadcrumb(b) ?? []);
  // 메시지와 예외 문구 속 쿼리 값을 가립니다.
  if (event.message) event.message = redactSecrets(event.message);
  for (const value of event.exception?.values ?? []) {
    if (value.value) value.value = redactSecrets(value.value);
  }
  return event;
}

// 기록 하나를 거릅니다. 콘솔 기록은 아예 버립니다(값을 찍은 로그가 섞일 수 있음).
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === "console") return null;
  const url = breadcrumb.data?.url;
  if (typeof url === "string") breadcrumb.data = { ...breadcrumb.data, url: url.split(/[?#]/)[0] };
  if (breadcrumb.message) breadcrumb.message = redactSecrets(breadcrumb.message);
  return breadcrumb;
}

// 방문자 행동을 따라가는 기능 이름들입니다.
const VISITOR_TRACKING = new Set(["BrowserSession", "Breadcrumbs"]);

// Sentry 기본 기능 목록에서 방문자 추적 기능만 뺍니다.
export function withoutVisitorTracking<T extends { name: string }>(integrations: T[]): T[] {
  return integrations.filter(({ name }) => !VISITOR_TRACKING.has(name));
}
