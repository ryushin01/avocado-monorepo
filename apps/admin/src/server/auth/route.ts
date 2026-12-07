import NextAuth from "next-auth";

import { authOptions } from "@/server/auth/options";

// Auth.js 요청 처리기. 로그인·로그아웃·세션 요청이 모두 이 하나로 들어옵니다.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
