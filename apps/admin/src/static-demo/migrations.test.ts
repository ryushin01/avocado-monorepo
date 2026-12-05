import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { MIGRATION_TAGS, MIGRATIONS } from "./migrations";

// 테스트는 apps/admin에서 돈다(vitest 작업 폴더).
const MIGRATIONS_DIR = path.join(process.cwd(), "src/db/migrations");

describe("정적 데모 마이그레이션 목록", () => {
  it("drizzle 마이그레이션 기록(meta/_journal.json)과 같은 순서로 모두 들어 있다", () => {
    const journal: { entries: { tag: string }[] } = JSON.parse(
      readFileSync(path.join(MIGRATIONS_DIR, "meta/_journal.json"), "utf8"),
    );
    expect(MIGRATION_TAGS).toEqual(journal.entries.map((e) => e.tag));
    MIGRATION_TAGS.forEach((tag, i) => {
      expect(MIGRATIONS[i]).toBe(readFileSync(path.join(MIGRATIONS_DIR, `${tag}.sql`), "utf8"));
    });
  });
});
