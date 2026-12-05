// 정적 데모의 로그인 상태. 서버의 JWT 쿠키 대신 브라우저 저장소에 직원 id와 만료 시각만 둔다.
const KEY = "avocado-admin-demo:session";
/** 서버 설정(authOptions.session.maxAge)과 같은 12시간 */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function readSessionUserId(now = Date.now()): string | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof value !== "object" || value === null) return undefined;
    const { uid, exp } = value as { uid?: unknown; exp?: unknown };
    return typeof uid === "string" && typeof exp === "number" && exp > now ? uid : undefined;
  } catch {
    return undefined;
  }
}

export function writeSession(uid: string, now = Date.now()) {
  localStorage.setItem(KEY, JSON.stringify({ uid, exp: now + MAX_AGE_MS }));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
