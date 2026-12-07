import { and, eq, isNull, lt, or, sql } from "drizzle-orm";

import type { Database } from "@/db/index";
import { loginAttempts } from "@/db/schema";

// 연속으로 이만큼 틀리면 잠급니다.
export const MAX_FAILURES = 5;
// 잠그는 시간, 그리고 실패 횟수를 이어서 세는 시간.
export const LOCK_MINUTES = 15;
const WINDOW = LOCK_MINUTES * 60_000;

// 로그인 연속 실패 잠금(이메일별).
// - 15분 안에 5번 틀리면 그때부터 15분 동안 잠급니다. 잠긴 동안에는 맞는 비밀번호도 받지 않습니다.
// - 성공하면 기록을 지웁니다. 마지막 실패가 15분 넘게 지났으면 처음부터 다시 셉니다.
// 이메일 기준이라 남이 일부러 틀려 잠글 수도 있지만, 사내 백오피스라 비밀번호 추측을 막는 쪽을 택했습니다.
export function createLoginAttemptRepository(db: Database) {
  // 이메일은 앞뒤 공백과 대소문자를 없애 같은 계정으로 모읍니다.
  const key = (email: string) => email.trim().toLowerCase();
  return {
    // 잠겨 있으면 풀리는 시각을 돌려줍니다.
    async lockedUntil(email: string, now: Date): Promise<Date | null> {
      const [row] = await db
        .select()
        .from(loginAttempts)
        .where(eq(loginAttempts.email, key(email)));
      // 잠금 시각이 아직 지나지 않았을 때만 잠긴 것으로 봅니다.
      return row?.lockedUntil && row.lockedUntil > now ? row.lockedUntil : null;
    },

    // 실패를 기록하고, 이번에 잠갔으면 풀리는 시각을 돌려줍니다. 읽고 나서 따로 쓰면 동시에 보낸 요청들이 같은 횟수를 읽어 잠금을 피해 가므로,
    // 세기와 잠그기를 쿼리 하나로 합니다.
    async recordFailure(email: string, now: Date): Promise<Date | null> {
      const windowStart = new Date(now.getTime() - WINDOW);
      // 기간이 지나고 잠금도 풀린 기록은 지웁니다. 남겨 둬도 다음 실패를 1부터 세므로 동작은 같고, 아무 이메일이나
      // 넣어 보는 요청으로 줄이 계속 늘지 않게 합니다.
      await db
        .delete(loginAttempts)
        .where(
          and(
            lt(loginAttempts.lastFailedAt, windowStart),
            or(isNull(loginAttempts.lockedUntil), lt(loginAttempts.lockedUntil, now)),
          ),
        );
      // 최근 실패 기간 안이면 횟수를 이어서 세고, 지났으면 1부터 다시 셉니다.
      const recent = sql`${loginAttempts.lastFailedAt} > ${windowStart.toISOString()}::timestamptz`;
      const failures = sql`case when ${recent} then ${loginAttempts.failures} + 1 else 1 end`;
      // 잠금이 풀리는 시각.
      const lockEnd = new Date(now.getTime() + WINDOW).toISOString();
      const [row] = await db
        .insert(loginAttempts)
        // 처음 실패한 이메일은 새로 기록합니다.
        .values({ email: key(email), failures: 1, lastFailedAt: now, lockedUntil: null })
        .onConflictDoUpdate({
          target: loginAttempts.email,
          // ON CONFLICT의 SET 식에서 열 이름은 바꾸기 전 값을 가리킵니다.
          set: {
            failures,
            lastFailedAt: now,
            // 실패가 한도(5번)에 닿으면 잠금 시각을 정하고, 아니면 비웁니다.
            lockedUntil: sql`case when ${failures} >= ${MAX_FAILURES} then ${lockEnd}::timestamptz else null end`,
          },
        })
        .returning({ lockedUntil: loginAttempts.lockedUntil });
      return row.lockedUntil;
    },

    async recordSuccess(email: string) {
      // 로그인에 성공하면 실패 기록을 지웁니다.
      await db.delete(loginAttempts).where(eq(loginAttempts.email, key(email)));
    },
  };
}
