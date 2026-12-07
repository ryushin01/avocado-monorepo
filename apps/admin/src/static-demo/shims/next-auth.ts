// 정적 데모 빌드에서 `next-auth` 대신 씁니다. 세션은 브라우저 저장소에서 읽습니다(../session.ts).
import { readSessionUserId } from "../session";

export type NextAuthOptions = Record<string, unknown>;

export async function getServerSession() {
  const id = readSessionUserId();
  return id ? { user: { id } } : null;
}
