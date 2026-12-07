import "server-only";

import { logError } from "@avocado/logger";
import { hash } from "bcryptjs";
import { sql } from "drizzle-orm";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { DEV_PASSWORD } from "@/server/auth/mock-users";
import { DEMO_RESET_MINUTES, isDemoMode } from "@/shared/config";

import { openDemoProxyDb } from "./demo-proxy";
import { createDemoResetter, type DbTarget, type DemoResetter, openSharedDemoDb, selectDbTarget } from "./demo-shared";
import { type Database, openPglite, openPostgres } from "./index";
import { insertSeedData, isEmpty } from "./seed";
import { createSeedData } from "./seed-data";
import { createSharedDbGuard, type SharedDbGuard } from "./shared-guard";

// 서버 전체가 함께 쓰는 DB 연결입니다.
// - DATABASE_URL이 있으면 PostgreSQL, 없으면 PGlite(PGLITE_DATA_DIR, 기본 .data/pglite).
// - 처음 열 때 마이그레이션을 적용하고, 비어 있으면 개발용 시드를 넣습니다(운영에서는 SEED_DEMO=1일 때만).
// - 공개 데모(NEXT_PUBLIC_DEMO_MODE=1)는 DATABASE_URL이 있으면 그 PostgreSQL을 모든 함수가 함께 쓰고(getSharedDemoDb, demo-shared.ts),
//   없으면 메모리 PGlite 하나를 /api/demo/db로 함께 씁니다(getDemoOwnerDb, demo-proxy.ts).
//   공유 DB에 닿지 않으면(장애·무료 한도 초과·오프라인) 이 인스턴스의 메모리 PGlite 시드로 대신 보여 주고 잠시 뒤 다시 시도합니다.
// 개발 서버 HMR로 모듈이 다시 로드돼도 연결을 유지하도록 globalThis에 보관합니다.
const globalForDb = globalThis as {
  dbPromise?: Promise<Database>;
  dbOpenedAt?: number;
  demoProxyDb?: Database;
  sharedDemoDb?: Promise<Database>;
  resetSharedDemoDb?: DemoResetter;
  sharedDemoGuard?: SharedDbGuard<Database>;
};

// 이 프로세스가 쓸 DB 종류. 데모 빌드 중(정적 화면 미리 만들기)에는 배포가 아직 없으므로 이 프로세스의 메모리 DB(local)를 씁니다.
export function dbTarget(): DbTarget {
  return selectDbTarget({
    demo: isDemoMode(),
    building: process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD,
    databaseUrl: process.env.DATABASE_URL,
  });
}

// 설정에 맞는 DB 연결을 돌려줍니다.
export function getDb(): Promise<Database> {
  switch (dbTarget()) {
    case "demo-shared":
      return getSharedDemoDbOrFallback();
    case "demo-proxy":
      return Promise.resolve((globalForDb.demoProxyDb ??= openDemoProxyDb(demoBaseUrl())));
    case "local":
      return getLocalDb();
  }
}

// 공개 데모가 함께 쓰는 PostgreSQL(Neon). 처음 열 때 마이그레이션을 적용하고, 요청마다 되돌릴 때가 됐는지 보고(대부분 메모리에서 끝납니다)
// 됐으면 한 인스턴스만 시드로 되돌립니다.
async function getSharedDemoDb(url: string): Promise<Database> {
  const db = await (globalForDb.sharedDemoDb ??= openSharedDemoDb(url, process.env.DATABASE_URL_UNPOOLED || url).catch(
    (error: unknown) => {
      globalForDb.sharedDemoDb = undefined;
      throw error;
    },
  ));
  const resetIfDue = (globalForDb.resetSharedDemoDb ??= createDemoResetter({
    intervalMs: DEMO_RESET_MINUTES * 60_000,
    seed: async (now) => ({ data: createSeedData({}, now), passwordHash: await hash(DEV_PASSWORD, 10) }),
    onError: (error) => logError("admin", "demo_reset_failed", { error }),
  }));
  await resetIfDue(db);
  return db;
}

// 공유 데모 DB를 쓰되, 닿지 않으면 이 인스턴스의 메모리 PGlite(개발용 시드)로 대신합니다.
// 시드 id가 고정이고 로그인은 JWT라, 함수마다 메모리 DB가 따로 생겨도 로그인과 화면은 그대로 동작합니다(바꾼 내용만 함수마다 다를 수 있음).
async function getSharedDemoDbOrFallback(): Promise<Database> {
  const guard = (globalForDb.sharedDemoGuard ??= createSharedDbGuard({
    open: () => getSharedDemoDb(process.env.DATABASE_URL ?? ""),
    probe: (db) => db.execute(sql`select 1`),
    // 잠금 대기(LOCK_TIMEOUT 20초)보다 길게 기다려, 다른 인스턴스가 되돌리는 중인 것을 장애로 보지 않습니다.
    openTimeoutMs: 25_000,
    probeTimeoutMs: 5000,
    probeEveryMs: 60_000,
    retryMs: 60_000,
    onError: (error) => logError("admin", "demo_shared_db_unreachable", { error }),
  }));
  return (await guard.get()) ?? getLocalDb();
}

// 공개 데모가 공유 DB 대신 메모리 데이터로 대체 중인지. 화면 위쪽 안내가 씁니다.
export async function isDemoDbOffline(): Promise<boolean> {
  if (dbTarget() !== "demo-shared") return false;
  await getDb().catch(() => {});
  return globalForDb.sharedDemoGuard?.offline() ?? false;
}

// DATABASE_URL이 없는 공개 데모의 실제 메모리 DB. /api/demo/db만 직접 쓰고, 나머지는 getDb()로 그 경로를 거칩니다.
export function getDemoOwnerDb(): Promise<Database> {
  return getLocalDb();
}

// 데모 배포의 공개 주소. Vercel의 배포별 주소는 배포 보호가 걸려 있어, 로그인 주소(NEXTAUTH_URL)나 운영 도메인을 씁니다.
function demoBaseUrl(): string {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.NEXTAUTH_URL || (production ? `https://${production}` : "");
  if (!url) throw new Error("공개 데모는 NEXTAUTH_URL이 있어야 합니다.");
  return url;
}

// 로컬(또는 데모의 메모리) DB를 한 번만 열어 모두가 나눠 씁니다. 열기에 실패하면 다음 요청이 다시 엽니다.
function getLocalDb(): Promise<Database> {
  if (isDemoMode()) resetExpiredDemoDb();
  return (globalForDb.dbPromise ??= open().catch((error) => {
    globalForDb.dbPromise = undefined;
    throw error;
  }));
}

async function open() {
  const demo = isDemoMode();
  globalForDb.dbOpenedAt = Date.now();
  const url = demo ? undefined : process.env.DATABASE_URL;
  const db = url
    ? await openPostgres(url)
    : await openPglite(demo ? "memory://" : (process.env.PGLITE_DATA_DIR ?? ".data/pglite"));
  const seedAllowed = demo || process.env.NODE_ENV !== "production" || process.env.SEED_DEMO === "1";
  if (seedAllowed && (await isEmpty(db))) {
    await insertSeedData(db, createSeedData(), await hash(DEV_PASSWORD, 10));
  }
  return db;
}

// 방문자가 바꾼 데모 데이터를 되돌립니다: 정해 둔 시간이 지난 메모리 DB를 버리고 다음 요청이 새로 만듭니다.
// 아직 그 DB로 처리 중인 요청이 끝나도록 1분 뒤에 닫습니다.
function resetExpiredDemoDb() {
  const { dbPromise, dbOpenedAt } = globalForDb;
  if (!dbPromise || !dbOpenedAt || Date.now() - dbOpenedAt < DEMO_RESET_MINUTES * 60_000) return;
  globalForDb.dbPromise = undefined;
  globalForDb.dbOpenedAt = undefined;
  void dbPromise.then(
    (db) => {
      const client = pgliteOf(db);
      setTimeout(() => void client?.close().catch(() => {}), 60_000).unref?.();
    },
    () => {},
  );
}

// Drizzle(PGlite) 안의 PGlite 연결.
export function pgliteOf(db: Database) {
  return (db as unknown as { $client?: import("@electric-sql/pglite").PGlite }).$client;
}
