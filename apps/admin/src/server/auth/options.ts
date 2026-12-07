import "server-only";

import { compare, hashSync } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { getDb } from "@/db/server";
import { createUserRepository } from "@/server/users/repository";

import { createLoginAttemptRepository } from "./login-attempts";

// 없는 계정에도 비교를 한 번 해서, 응답 시간으로 계정이 있는지 알 수 없게 합니다.
const DUMMY_HASH = hashSync("no-such-account", 10);

// 로그인 설정(Auth.js v4, 이메일·비밀번호).
// - 세션은 JWT(쿠키)라 서버에서 바로 끊을 수 없습니다. 대신 getCurrentUser가 요청마다 DB에서 재직 여부를 다시 확인해, 퇴사 처리한 직원은 바로 막습니다.
// - 운영에서는 NEXTAUTH_SECRET·NEXTAUTH_URL을 꼭 설정합니다(개발 값은 .env.development).
export const authOptions: NextAuthOptions = {
  // 세션은 12시간짜리 JWT 쿠키입니다.
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  // 로그인·오류 화면 모두 /login입니다.
  pages: { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "이메일",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials) {
        // 이메일은 공백을 다듬고, 비밀번호가 비면 시도하지 않습니다.
        const email = credentials?.email?.trim();
        const password = credentials?.password;
        if (!email || !password) return null;
        const db = await getDb();
        const attempts = createLoginAttemptRepository(db);
        const now = new Date();
        // 잠겨 있으면 비밀번호를 확인하지 않습니다. 로그인 화면이 error=locked로 안내합니다.
        // 잠겨 있으면 비밀번호를 확인하지 않습니다.
        if (await attempts.lockedUntil(email, now)) throw new Error("locked");

        const found = await createUserRepository(db).findForLogin(email);
        // 없는 계정이어도 같은 시간이 걸리도록 비교는 항상 합니다.
        const ok = await compare(password, found?.passwordHash ?? DUMMY_HASH);
        // 없는 계정·비밀번호 없음·틀린 비밀번호·퇴사 직원 모두 같은 실패로 처리합니다.
        if (!found || !found.passwordHash || !ok || !found.user.active) {
          // 이번 실패로 잠기면 locked 오류, 아니면 일반 실패(null)입니다.
          if (await attempts.recordFailure(email, now)) throw new Error("locked");
          return null;
        }
        // 성공하면 실패 기록을 지웁니다.
        await attempts.recordSuccess(email);
        return { id: found.user.id, name: found.user.name, email: found.user.email };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      // 토큰에 직원 id만 담습니다.
      if (user) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.uid === "string") {
        // 세션에서 직원 id를 읽을 수 있게 붙입니다.
        (session.user as { id?: string }).id = token.uid;
      }
      return session;
    },
  },
};
