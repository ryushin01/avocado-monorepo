import "server-only";

import { connection } from "next/server";

import { getDb } from "@/db/server";

import { createUserRepository } from "./repository";
import type { UserInput } from "@/entities/user";

// 직원 데이터 접근 창구. 화면·서버 액션은 저장소 대신 이 함수들을 부릅니다.
const repository = async () => createUserRepository(await getDb());

export async function listUsers() {
  await connection();
  return (await repository()).list();
}

export async function createUser(input: UserInput, passwordHash: string) {
  return (await repository()).create(input, passwordHash);
}

export async function updateUser(
  id: string,
  input: UserInput,
  actorId: string,
  version: number,
  passwordHash?: string,
) {
  return (await repository()).update(id, input, actorId, version, passwordHash);
}

export async function setUserActive(id: string, active: boolean, actorId: string) {
  return (await repository()).setActive(id, active, actorId);
}
