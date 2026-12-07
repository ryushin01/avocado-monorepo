// 서버 없는 정적 데모 빌드인지(NEXT_PUBLIC_ 값은 빌드할 때 번들에 글자로 박힘). 이 안에는 비밀값을 두지 않습니다.
export function isStaticDemo(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
}
