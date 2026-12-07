/**
 * @param {{ imgSrc?: string[], wasm?: boolean }} [options]
 * imgSrc: 'self' 외에 이미지를 불러올 곳. wasm: 브라우저에서 WebAssembly를 돌리는지(정적 데모의 브라우저 PGlite)
 */
// 세 앱이 함께 쓰는 보안 응답 헤더 목록입니다. next.config.ts의 headers()와 정적 데모의 _headers 파일이 이것을 씁니다.
export function securityHeaders({ imgSrc = [], wasm = false } = {}) {
  // 개발 서버에서만 필요한 허용(소스 맵용 eval, 새로고침용 웹소켓)을 켜기 위해 환경을 봅니다.
  const dev = process.env.NODE_ENV === "development";
  // Content-Security-Policy: 페이지가 어디서 무엇을 불러올 수 있는지 정하는 목록입니다. 줄마다 하나의 지시어입니다.
  const csp = [
    // 따로 정하지 않은 종류는 같은 출처('self')에서만 받습니다.
    "default-src 'self'",
    // 스크립트는 같은 출처와 인라인만 허용합니다. nonce 방식은 Partial Prefetching과 함께 쓸 수 없어 'unsafe-inline'을 남겼습니다.
    `script-src 'self' 'unsafe-inline'${wasm ? " 'wasm-unsafe-eval'" : ""}${dev ? " 'unsafe-eval'" : ""}`,
    // Tailwind·Base UI가 style 속성을 쓰므로 인라인 스타일을 허용합니다.
    "style-src 'self' 'unsafe-inline'",
    // 이미지는 같은 출처, data:/blob: URL, 그리고 앱이 넘긴 외부 주소만 허용합니다.
    `img-src ${["'self'", "data:", "blob:", ...imgSrc].join(" ")}`,
    // 글꼴은 저장소에 함께 둔 파일만 씁니다(외부 글꼴 서버 없음).
    "font-src 'self' data:",
    // fetch·웹소켓 같은 연결은 같은 출처로만 보냅니다.
    `connect-src 'self'${dev ? " ws:" : ""}`,
    // 플러그인(<object>, <embed>)은 쓰지 않으므로 막습니다.
    "object-src 'none'",
    // <base> 태그로 상대 주소의 기준을 바꾸는 공격을 막습니다.
    "base-uri 'self'",
    // 폼은 같은 출처로만 제출됩니다.
    "form-action 'self'",
    // 다른 사이트가 이 페이지를 <iframe>에 넣지 못하게 합니다(클릭재킹 방지).
    "frame-ancestors 'none'",
    // 지시어들을 "; "로 이어 헤더 값 한 줄로 만듭니다.
  ].join("; ");

  // 브라우저에 보낼 헤더 이름과 값의 목록입니다.
  return [
    { key: "Content-Security-Policy", value: csp },
    // CSP를 모르는 오래된 브라우저를 위한 iframe 금지입니다.
    { key: "X-Frame-Options", value: "DENY" },
    // 브라우저가 파일 종류를 짐작해(MIME 스니핑) 스크립트로 실행하지 않게 합니다.
    { key: "X-Content-Type-Options", value: "nosniff" },
    // 다른 사이트로 이동할 때는 주소 중 출처(도메인)만 알려 줍니다.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // 쓰지 않는 기기 권한(카메라·마이크·위치)을 처음부터 끕니다.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    // 한 번 접속한 브라우저는 1년 동안 HTTPS로만 접속합니다.
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ];
}
