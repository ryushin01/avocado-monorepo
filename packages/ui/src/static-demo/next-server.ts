// 정적 데모용 next/server 흉내입니다. 서버의 connection()은 "요청이 올 때까지 기다리기"인데, 브라우저에서는 기다릴 것이 없어 바로 끝납니다.
export async function connection(): Promise<void> {}
