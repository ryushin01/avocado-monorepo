// 정적 데모 빌드에서 `@/db/server` 대신 쓰는 브라우저 DB.
// 서버와 같은 PostgreSQL(PGlite)·마이그레이션·시드를 브라우저 IndexedDB에 두고, 저장소(src/server/*/repository)는 그대로 씁니다.
import { PGlite } from "@electric-sql/pglite";
import { hash } from "bcryptjs";
import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pglite";

import type { Database } from "@/db/index";
import * as schema from "@/db/schema";
import { insertSeedData, isEmpty } from "@/db/seed";
import { createSeedData } from "@/db/seed-data";
import { DEV_PASSWORD } from "@/server/auth/mock-users";
import { DEMO_RESET_MINUTES } from "@/shared/config";

import { MIGRATIONS } from "./migrations";

// 브라우저 IndexedDB의 DB 이름과, 마지막으로 시드를 넣은 시각을 적어 둘 저장소 키.
const DATA_DIR = "idb://avocado-admin-demo";
const SEEDED_AT_KEY = "avocado-admin-demo:seeded-at";

let dbPromise: Promise<Database> | undefined;

export function getDb(): Promise<Database> {
  return (dbPromise ??= openStaticDemoDb(DATA_DIR).catch((error: unknown) => {
    dbPromise = undefined;
    throw error;
  }));
}

// 정적 데모는 공유 DB를 쓰지 않으므로 대체 중일 일이 없습니다.
export async function isDemoDbOffline(): Promise<boolean> {
  return false;
}

// 시드를 넣은 지 정해 둔 시간이 지났는지 봅니다.
export function isSeedExpired(seededAt: string | null, now = Date.now()): boolean {
  const at = Number(seededAt);
  return !Number.isFinite(at) || at <= 0 || now - at >= DEMO_RESET_MINUTES * 60_000;
}

// 브라우저 DB를 열고 마이그레이션을 적용합니다. 비었거나 시드를 넣은 지 오래됐으면 처음 상태로 되돌립니다.
export async function openStaticDemoDb(dataDir: string): Promise<Database> {
  const client = await PGlite.create(dataDir);
  const db = drizzle({ client, schema }) as unknown as Database;
  await migrate(client);
  if ((await isEmpty(db)) || isSeedExpired(localStorage.getItem(SEEDED_AT_KEY))) await reseed(db);
  return db;
}

// drizzle 마이그레이터는 파일을 읽어야 해서, 빌드에 넣은 SQL을 차례로 적용하고 적용한 번호를 남깁니다.
async function migrate(client: PGlite) {
  await client.exec("create table if not exists demo_migrations (idx integer primary key)");
  const { rows } = await client.query<{ idx: number }>("select idx from demo_migrations");
  const applied = new Set(rows.map((r) => r.idx));
  for (const [idx, sql] of MIGRATIONS.entries()) {
    if (applied.has(idx)) continue;
    await client.transaction(async (tx) => {
      for (const statement of sql.split("--> statement-breakpoint")) {
        if (statement.trim()) await tx.exec(statement);
      }
      await tx.query("insert into demo_migrations (idx) values ($1)", [idx]);
    });
  }
}

async function reseed(db: Database) {
  const tables = Object.values(schema).flatMap((table) => (is(table, PgTable) ? [`"${getTableName(table)}"`] : []));
  await db.transaction(async (tx) => {
    await tx.execute(sql.raw(`truncate ${tables.join(", ")} cascade`));
    await insertSeedData(tx as unknown as Database, createSeedData(), await hash(DEV_PASSWORD, 10));
  });
  localStorage.setItem(SEEDED_AT_KEY, String(Date.now()));
}
