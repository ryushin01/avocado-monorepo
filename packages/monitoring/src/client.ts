// 브라우저 오류 모니터링(Sentry)을 늦게 불러오는 도우미입니다.
// Sentry SDK는 크므로 첫 화면이 다 그려진 뒤에 따로 받아, 첫 화면의 자바스크립트를 늘리지 않습니다.
import { withoutVisitorTracking, type SentryOptions } from "./options";

// import("./sentry")가 돌려줄 모듈의 타입입니다(실제로 받기 전에도 타입만 씁니다).
type SentryModule = typeof import("./sentry");

// Sentry를 받기 전에 모아 둘 오류의 최대 수. 오류가 반복돼도 메모리를 계속 쓰지 않게 합니다.
const MAX_EARLY_ERRORS = 20;
// 받지 못했을 때 다시 시도하기까지 기다리는 시간. 실패할 때마다 두 배로 늘리되 10분을 넘기지 않습니다.
const RETRY_BASE_MS = 30_000;
const RETRY_MAX_MS = 10 * 60_000;

// 앱마다 한 번 만들어(shared/lib/monitoring) instrumentation-client.ts와 오류 화면이 씁니다.
export function createMonitoring(sentryOptions: SentryOptions) {
  // 받는 중인 Sentry(Promise), 다 받은 Sentry, 실패 횟수, 다음 시도 시각을 이 함수 안에 가둬 둡니다(클로저).
  let sentry: Promise<SentryModule | null> | null = null;
  let ready: SentryModule | null = null;
  let failures = 0;
  let retryAt = 0;
  // Sentry를 받는 동안 난 오류. type이 있으면 전역 처리기가 잡은 "처리되지 않은 오류"입니다.
  const early: { error: unknown; type?: string }[] = [];
  // 상한까지만 모읍니다.
  const keep = (error: unknown, type?: string) => {
    if (early.length < MAX_EARLY_ERRORS) early.push({ error, type });
  };

  // Sentry 받기를 시작합니다. DSN이 없거나, 이미 받는 중이거나, 서버이거나, 다시 시도할 때가 아니면 아무것도 하지 않습니다.
  function initMonitoring() {
    if (!sentryOptions.enabled || sentry || typeof window === "undefined" || Date.now() < retryAt) return;
    // 받는 동안 난 전역 오류와 처리되지 않은 Promise 거부를 모아 둡니다.
    const onError = (event: ErrorEvent) => keep(event.error ?? event.message, "onerror");
    const onRejection = (event: PromiseRejectionEvent) => keep(event.reason, "onunhandledrejection");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    // 다 받았거나 실패하면 모으기를 멈춥니다.
    const stopBuffering = () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
    // 첫 화면 뒤 → 모듈 받기 → 초기화 순서로 이어 갑니다.
    sentry = afterFirstPaint()
      .then(() => import("./sentry"))
      .then((Sentry) => {
        // 방문자 추적 기능(세션·행동 기록)은 빼고 초기화합니다.
        Sentry.init({ ...sentryOptions, integrations: withoutVisitorTracking });
        stopBuffering();
        failures = 0;
        ready = Sentry;
        // 모아 둔 오류를 보냅니다. splice(0)은 배열을 비우면서 꺼낸 원소들을 돌려줍니다.
        for (const { error, type } of early.splice(0)) {
          if (type) captureUnhandled(Sentry, error, type);
          else Sentry.captureException(error);
        }
        return Sentry;
      })
      // 받지 못하면(오프라인·차단) 모은 오류를 버리고, 늘어나는 간격으로 다시 시도합니다.
      .catch((error: unknown) => {
        console.warn("오류 모니터링(Sentry)을 불러오지 못했습니다.", error);
        stopBuffering();
        early.length = 0;
        failures += 1;
        const delay = Math.min(RETRY_BASE_MS * 2 ** (failures - 1), RETRY_MAX_MS);
        retryAt = Date.now() + delay;
        sentry = null;
        setTimeout(initMonitoring, delay);
        return null;
      });
  }

  // 화면에서 잡은 오류를 보냅니다. 아직 받기 전이면 받기를 시작하고 오류는 모아 둡니다.
  function captureException(error: unknown) {
    if (!sentryOptions.enabled) return;
    if (ready) {
      ready.captureException(error);
      return;
    }
    initMonitoring();
    if (sentry) keep(error);
  }

  return { initMonitoring, captureException };
}

// 페이지 load가 끝나고 브라우저가 한가할 때 풀리는 Promise입니다.
function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    // requestIdleCallback이 있으면 한가할 때(늦어도 3초 안), 없으면(사파리 일부) 바로 다음 차례에 풉니다.
    const idle = () =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(() => resolve(), { timeout: 3000 })
        : setTimeout(resolve, 0);
    // 이미 다 불러왔으면 바로 한가할 때를 기다립니다.
    if (document.readyState === "complete") idle();
    else {
      // load가 오지 않는 경우를 대비해 10초 뒤에는 그냥 풉니다.
      const deadline = setTimeout(resolve, 10_000);
      const onLoad = () => {
        clearTimeout(deadline);
        idle();
      };
      window.addEventListener("load", onLoad, { once: true });
    }
  });
}

// 전역 처리기가 잡은 오류를 "처리되지 않음"으로 표시해 보냅니다(Sentry 대시보드에서 구분됨).
function captureUnhandled(Sentry: SentryModule, error: unknown, type: string) {
  Sentry.withScope((scope) => {
    scope.addEventProcessor((event) => {
      for (const value of event.exception?.values ?? []) value.mechanism = { type, handled: false };
      return event;
    });
    Sentry.captureException(error);
  });
}
