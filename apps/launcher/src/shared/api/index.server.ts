// 서버 컴포넌트가 읽는 백오피스 호출의 공개 API입니다. 손님 화면(클라이언트)이 부르는 서버 액션은 index.ts로 나눴습니다.
export { fetchCafeGames, fetchCafeGamesOrSnapshot, fetchWaitlist, type ApiResult } from "./backoffice";
