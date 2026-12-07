// 정적 데모용 next/headers 흉내입니다. 브라우저에는 요청 헤더·쿠키가 없으므로 빈 값을 돌려줍니다.
export async function headers(): Promise<Headers> {
  return new Headers();
}

// 쿠키를 읽는 코드가 있어도 오류 없이 "없음"으로 동작하게 같은 모양의 객체를 돌려줍니다.
export async function cookies() {
  return { get: () => undefined, getAll: () => [], has: () => false };
}
