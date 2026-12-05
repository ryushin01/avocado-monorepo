// 정적 데모 빌드에서 `next/server` 대신 쓴다. 서버 코드가 쓰는 connection()만 둔다(브라우저에는 요청이 없다).
export async function connection(): Promise<void> {}
