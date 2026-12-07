import "server-only";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { getDb } from "@/db/server";
import { createUserRepository } from "@/server/users/repository";

import { authOptions } from "./options";
import type { User } from "@/entities/user";

// 로그인한 직원. 요청마다 한 번만 읽습니다. 세션 쿠키를 읽으므로 호출하는 컴포넌트는 <Suspense> 안에 있어야 합니다.
// 로그인하지 않았거나 그사이 퇴사 처리됐으면 로그인 화면으로 보냅니다.
export const getCurrentUser = cache(async (): Promise<User> => {
  const user = await getSignedInUser();
  // 관리자가 정한 임시 비밀번호면 본인 비밀번호로 바꾸기 전에는 다른 화면을 쓸 수 없습니다.
  // 임시 비밀번호 상태면 비밀번호 변경 화면으로 보냅니다.
  if (user.mustChangePassword) redirect("/password");
  return user;
});

// 로그인했고 재직 중인 직원(임시 비밀번호 여부는 보지 않습니다). 비밀번호 변경 화면·액션만 직접 쓰고, 나머지는 getCurrentUser를 씁니다.
export const getSignedInUser = cache(async (): Promise<User> => {
  // 세션 확인은 요청마다 해야 하므로 미리 렌더링하지 않습니다(Auth.js가 내부에서 난수를 씁니다).
  await connection();
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  // 로그인하지 않았으면 로그인 화면으로 보냅니다.
  if (!id) redirect("/login");
  // 세션의 id로 DB에서 직원을 다시 읽어 재직 여부를 확인합니다.
  const user = await createUserRepository(await getDb()).get(id);
  // 없거나 퇴사 처리된 직원은 안내와 함께 로그인 화면으로 보냅니다.
  if (!user || !user.active) redirect("/login?error=inactive");
  return user;
});
