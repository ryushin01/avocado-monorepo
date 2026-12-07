import { sql } from "drizzle-orm";

import type { Database } from "@/db/index";
import { rateLimits } from "@/db/schema";

export type RateLimit = { limit: number; windowMs: number };
export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

// 고정 시간 구간 요청 제한. DB에 세므로 서버를 여러 대 띄우거나 다시 켜도 이어서 셉니다.
// 확인과 증가를 쿼리 하나로 해서 동시에 들어온 요청도 빠짐없이 셉니다.
export function createRateLimiter(db: Database) {
  return {
    async consume(key: string, { limit, windowMs }: RateLimit, now: Date): Promise<RateLimitResult> {
      // 구간 시작 시각: 지금에서 구간 길이를 뺀 시각.
      const windowStart = new Date(now.getTime() - windowMs).toISOString();
      // 이 줄의 구간이 아직 끝나지 않았는지.
      const started = sql`${rateLimits.windowStartedAt} > ${windowStart}::timestamptz`;
      const [row] = await db
        .insert(rateLimits)
        .values({ key, count: 1, windowStartedAt: now })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            // 구간 안이면 횟수를 하나 올리고, 지났으면 1부터 다시 셉니다.
            count: sql`case when ${started} then ${rateLimits.count} + 1 else 1 end`,
            // 구간이 지났으면 시작 시각도 지금으로 옮깁니다.
            windowStartedAt: sql`case when ${started} then ${rateLimits.windowStartedAt} else ${now.toISOString()}::timestamptz end`,
          },
        })
        .returning({ count: rateLimits.count, windowStartedAt: rateLimits.windowStartedAt });
      // 한도 이내면 허용.
      if (row.count <= limit) return { allowed: true };
      // 구간이 끝나는 시각까지 남은 초를 다시 시도할 시간으로 알려 줍니다.
      const resetAt = row.windowStartedAt.getTime() + windowMs;
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000)) };
    },
  };
}
