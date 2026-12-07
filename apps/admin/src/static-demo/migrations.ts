// 정적 데모 브라우저 DB에 적용할 마이그레이션 SQL. 빌드가 파일 내용을 문자열로 넣습니다(next.config.ts의 "*.sql" 규칙).
// 새 마이그레이션을 만들면 여기에도 더합니다(migrations.test.ts가 meta/_journal.json과 맞는지 봅니다).
import m0 from "@/db/migrations/0000_init.sql";
import m1 from "@/db/migrations/0001_kiosk_devices_login_security.sql";
import m2 from "@/db/migrations/0002_audit_logs.sql";
import m3 from "@/db/migrations/0003_rate_limits.sql";
import m4 from "@/db/migrations/0004_edit_versions.sql";
import m5 from "@/db/migrations/0005_tables_online_booking.sql";
import m6 from "@/db/migrations/0006_play_sessions_open_idx.sql";

export const MIGRATIONS: readonly string[] = [m0, m1, m2, m3, m4, m5, m6];
export const MIGRATION_TAGS: readonly string[] = [
  "0000_init",
  "0001_kiosk_devices_login_security",
  "0002_audit_logs",
  "0003_rate_limits",
  "0004_edit_versions",
  "0005_tables_online_booking",
  "0006_play_sessions_open_idx",
];
