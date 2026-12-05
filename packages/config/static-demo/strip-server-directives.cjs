// 정적 데모 빌드(NEXT_PUBLIC_STATIC_DEMO=1) 전용 Turbopack 로더. 앱 소스에만 쓴다.
// - 서버 액션 파일의 "use server"와 `import "server-only"`를 지워, 같은 코드를 브라우저 번들에서 보통 함수로 쓰게 한다.
// - Next.js는 클라이언트 번들에서 next/cache·next/server·next/headers를 가져오는 것을 막으므로, 가져오는 이름을
//   `static-demo/next-cache`·`static-demo/next-server`·`static-demo/next-headers`로 바꾼다. 각 앱 next.config의 resolveAlias가 브라우저용 모듈로 잇는다.
// 서버 빌드(평소 배포·테스트)에는 쓰이지 않는다.
module.exports = function stripServerDirectives(source) {
  return source
    .replace(/^\s*["']use server["'];?\s*$/m, "")
    .replace(/^\s*import\s+["']server-only["'];?\s*$/gm, "")
    .replace(/from\s+["']next\/(cache|server|headers)["']/g, 'from "static-demo/next-$1"');
};
