// 공개 데모 설정 읽기. NEXT_PUBLIC_ 값은 빌드할 때 번들에 글자로 박히므로 비밀값을 두지 않습니다.
// 서버 모드 데모(Vercel 시절)인지
export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "1";
}

// 데모 안내 띠에 걸 백오피스 데모 주소. 빈 문자열이면 링크를 숨깁니다.
export function demoBackofficeUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_DEMO_BACKOFFICE_URL || undefined;
}

// 서버 없는 정적 데모 빌드인지(브라우저 안 가짜 백오피스를 씀)
export function isStaticDemo(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
}
