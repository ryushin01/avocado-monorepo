// 세 앱의 서버 오류 로그를 한 줄 JSON으로 남기는 작은 로거입니다.
// 로그·Sentry에 손님 정보가 남지 않도록 지우는(redact) 규칙도 여기에 모았습니다.
// 로그에 함께 남길 값들(이름 → 값)
type Fields = Record<string, unknown>;

// DB 오류 메시지에 붙는 쿼리 값(params: …)을 "[생략]"으로 바꿉니다. 손님 전화번호 같은 값이 들어 있기 때문입니다.
export function redactSecrets(text: string) {
  // "params:"부터 다음 스택 줄(at …)이나 끝까지를 바꿉니다. [\s\S]*?는 줄바꿈까지 포함해 가장 짧게 고릅니다.
  return text.replace(/\nparams: [\s\S]*?(?=\n\s+at |$)/g, "\nparams: [생략]");
}

// 요청 주소에서 쿼리 문자열(?phone4=… 등)을 떼어 냅니다.
export const stripQuery = (path: string) => path.split("?")[0];

// 오류 하나를 로그에 남길 값들로 풀어 씁니다. 메시지·스택·원인 모두 가린 뒤 남깁니다.
function describeError(error: unknown): Fields {
  // Error가 아닌 값(문자열 등)이 던져지면 글자로 바꿔 메시지로만 남깁니다.
  if (!(error instanceof Error)) return { message: redactSecrets(String(error)) };
  // cause(원인 오류)와 digest(Next.js 오류 번호)는 표준 타입에 없거나 unknown이라 필요한 모양으로 읽습니다.
  const cause = error.cause as { message?: unknown; code?: unknown } | undefined;
  const digest = (error as { digest?: unknown }).digest;
  return {
    name: error.name,
    message: redactSecrets(error.message),
    stack: error.stack ? redactSecrets(error.stack) : undefined,
    // 화면의 "오류 번호"와 같은 값이라, 문의를 받으면 이 값으로 로그를 찾습니다.
    digest: typeof digest === "string" ? digest : undefined,
    cause: typeof cause?.message === "string" ? redactSecrets(cause.message) : undefined,
    // DB 드라이버 오류 코드(예: 23505 중복)
    causeCode: typeof cause?.code === "string" ? cause.code : undefined,
  };
}

// 콘솔·Sentry에 넘길 수 있도록 개인정보를 지운 오류 사본을 만듭니다(원본은 건드리지 않음).
function redactError(error: Error) {
  const copy = new Error(redactSecrets(error.message));
  copy.name = error.name;
  copy.stack = error.stack ? redactSecrets(error.stack) : undefined;
  const cause = error.cause as { message?: unknown } | undefined;
  if (typeof cause?.message === "string") copy.cause = redactSecrets(cause.message);
  const digest = (error as { digest?: unknown }).digest;
  // digest가 있으면 사본에도 붙여 오류 번호가 이어지게 합니다.
  return digest === undefined ? copy : Object.assign(copy, { digest });
}

// Next.js가 서버 오류를 console.error로 그대로 찍을 때도 쿼리 값을 가리도록 console.error를 감쌉니다.
export function redactConsoleErrors() {
  // 원래 함수를 먼저 기억해 두고, 가린 값으로 그것을 부릅니다.
  const original = console.error;
  console.error = (...args: unknown[]) => {
    original(
      ...args.map((arg) => {
        if (arg instanceof Error) return redactError(arg);
        return typeof arg === "string" ? redactSecrets(arg) : arg;
      }),
    );
  };
}

// 정보 로그 한 줄. 시각·서비스·사건 이름을 함께 남겨 로그 검색이 쉽게 합니다.
export function logInfo(service: string, event: string, fields: Fields = {}) {
  console.info(JSON.stringify({ level: "info", time: new Date().toISOString(), service, event, ...fields }));
}

// 오류를 외부 모니터링(Sentry)에도 보내는 함수의 모양입니다.
export type ErrorReporter = (report: { service: string; event: string; error?: Error; fields: Fields }) => void;

// 등록된 보고 함수. 서버 모니터링이 켜질 때 registerServerMonitoring이 채웁니다.
let reporter: ErrorReporter | undefined;

// 보고 함수를 등록하거나(undefined면) 해제합니다.
export function reportErrorsTo(next: ErrorReporter | undefined) {
  reporter = next;
}

// 오류 로그 한 줄을 남기고, 보고 함수가 있으면 가린 오류를 넘깁니다.
export function logError(service: string, event: string, fields: Fields = {}) {
  // error는 따로 풀어 쓰고, 나머지 값은 그대로 남깁니다.
  const { error, ...rest } = fields;
  console.error(
    JSON.stringify({
      level: "error",
      time: new Date().toISOString(),
      service,
      event,
      ...rest,
      ...(error === undefined ? {} : describeError(error)),
    }),
  );
  // 모니터링이 꺼져 있으면 로그만 남기고 끝냅니다.
  if (!reporter) return;
  // 보고하다 실패해도 원래 요청 처리를 망치지 않도록 오류를 삼킵니다(로그는 이미 남김).
  try {
    reporter({
      service,
      event,
      error:
        error === undefined
          ? undefined
          : error instanceof Error
            ? redactError(error)
            : new Error(redactSecrets(String(error))),
      fields: rest,
    });
  } catch {}
}

// Next.js의 onRequestError가 넘긴 요청 오류를 남깁니다. 헤더와 쿼리 문자열은 남기지 않습니다.
export function logRequestError(
  service: string,
  error: unknown,
  request: { path: string; method: string },
  context: { routePath?: string; routeType?: string; renderSource?: string },
) {
  logError(service, "request_error", {
    method: request.method,
    path: stripQuery(request.path),
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: context.renderSource,
    error,
  });
}
