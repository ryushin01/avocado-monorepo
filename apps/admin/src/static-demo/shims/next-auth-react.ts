// 정적 데모 빌드에서 `next-auth/react` 대신 씁니다. 로그인은 서버와 같은 authorize(잠금·재직 확인)를 브라우저 DB로 부릅니다.
import { authOptions } from "@/server/auth/options";

import { notifyDataChanged } from "@avocado/ui/static-demo/data-version";
import { clearSession, writeSession } from "../session";
import type { CredentialsConfig } from "./next-auth-credentials";

type SignInResult = { ok: boolean; error: string | null; status: number; url: string | null };

export async function signIn(
  _provider: string,
  { email, password }: { email?: string; password?: string; redirect?: boolean },
): Promise<SignInResult> {
  const [provider] = authOptions.providers as unknown as CredentialsConfig[];
  try {
    const user = await provider.authorize({ email: email ?? "", password: password ?? "" });
    if (!user) return { ok: false, error: "CredentialsSignin", status: 401, url: null };
    writeSession(user.id);
    notifyDataChanged();
    return { ok: true, error: null, status: 200, url: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "CredentialsSignin", status: 401, url: null };
  }
}

export async function signOut({ callbackUrl = "/login" }: { callbackUrl?: string } = {}) {
  clearSession();
  window.location.assign(callbackUrl);
}
