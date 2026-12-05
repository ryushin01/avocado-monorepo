// 정적 데모 빌드에서 `next/headers` 대신 쓴다. 브라우저에는 들어온 요청이 없으므로 빈 머리글·쿠키를 돌려준다.
export async function headers(): Promise<Headers> {
  return new Headers();
}

export async function cookies() {
  return { get: () => undefined, getAll: () => [], has: () => false };
}
