import {
  boolean,
  date,
  index,
  integer,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import type { AuditAction } from "@/entities/audit";
import type { Role } from "@/entities/user";
import type { CafeStatus } from "@/entities/cafe";
import type { GameCategory, GameDifficulty } from "@/entities/game";
import type { InventoryStatus } from "@/entities/inventory";
import type { ReservationSource, ReservationStatus } from "@/entities/reservation";
import type { WaitlistStatus } from "@/entities/waitlist";

// 시각은 모두 timestamptz로 저장하고, 도메인 타입(ISO 문자열)으로는 repository에서 바꾼다.
const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/**
 * 편집 폼의 낙관적 잠금. 직원이 폼으로 고치는 행은 바꿀 때마다 새 버전을 받고, 저장할 때 폼을 연 시점의 값과 같아야 쓴다.
 * 그사이 다른 직원이 바꿨으면 덮어쓰지 않고 다시 보게 한다(repository의 "changed").
 * 버전은 모든 표가 함께 쓰는 시퀀스에서 받아 같은 값이 다시 나오지 않는다. 그래서 재고를 제외했다가 같은 게임을
 * 다시 등록한 새 행도 예전 행의 버전과 겹치지 않아, 예전에 연 폼이 새 행을 덮어쓰지 못한다.
 */
export const rowVersion = pgSequence("row_version", { maxValue: 2147483647 });
const version = () =>
  integer("version")
    .notNull()
    .default(sql`nextval('row_version')`);

export const cafes = pgTable("cafes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  region: text("region").notNull(),
  address: text("address"),
  phone: text("phone"),
  openedAt: date("opened_at", { mode: "string" }).notNull(),
  status: text("status").$type<CafeStatus>().notNull(),
  closedAt: at("closed_at"),
  version: version(),
});

/** 매장의 테이블. 예약은 테이블 하나를 2시간 쓴다(정원·배정 규칙: entities/reservation/model/seating.ts). */
export const cafeTables = pgTable(
  "cafe_tables",
  {
    id: text("id").primaryKey(),
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    /** 매장 안에서 부르는 이름 (예: A1, 창가 2) */
    label: text("label").notNull(),
    seats: integer("seats").notNull(),
    /** 쓰지 않는 테이블은 지우지 않고 끈다(지난 예약이 가리킬 수 있음). */
    active: boolean("active").notNull().default(true),
    createdAt: at("created_at").notNull(),
  },
  (t) => [uniqueIndex("cafe_tables_cafe_label_idx").on(t.cafeId, t.label)],
);

export const games = pgTable("games", {
  id: text("id").primaryKey(),
  bggId: integer("bgg_id"),
  name: text("name").notNull(),
  englishName: text("english_name"),
  imageUrl: text("image_url"),
  thumbnailUrl: text("thumbnail_url"),
  categories: text("categories").array().$type<GameCategory[]>().notNull(),
  minPlayers: integer("min_players").notNull(),
  maxPlayers: integer("max_players").notNull(),
  playTimeMin: integer("play_time_min").notNull(),
  playTimeMax: integer("play_time_max").notNull(),
  difficulty: text("difficulty").$type<GameDifficulty>().notNull(),
  createdAt: at("created_at").notNull(),
  version: version(),
});

export const inventoryItems = pgTable(
  "inventory_items",
  {
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id),
    quantity: integer("quantity").notNull(),
    status: text("status").$type<InventoryStatus>().notNull(),
    updatedAt: at("updated_at").notNull(),
    version: version(),
  },
  (t) => [primaryKey({ columns: [t.cafeId, t.gameId] })],
);

export const playSessions = pgTable(
  "play_sessions",
  {
    id: text("id").primaryKey(),
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id),
    startedAt: at("started_at").notNull(),
    returnedAt: at("returned_at"),
    playerCount: integer("player_count").notNull(),
    table: text("table_label"),
  },
  (t) => [
    index("play_sessions_cafe_started_idx").on(t.cafeId, t.startedAt),
    // 반납 전(이용 중) 기록만 담는 부분 인덱스. 이용 기록은 지우지 않고 쌓이므로, 요청마다 세는 이용 중 수(countInUse)가 전체를 훑지 않게 한다.
    index("play_sessions_open_idx")
      .on(t.cafeId, t.gameId)
      .where(sql`${t.returnedAt} is null`),
  ],
);

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: text("role").$type<Role>().notNull(),
    cafeId: text("cafe_id").references(() => cafes.id),
    active: boolean("active").notNull(),
    /** bcrypt. 없으면 로그인할 수 없다(비밀번호를 정하기 전). */
    passwordHash: text("password_hash"),
    /** 관리자가 정한 임시 비밀번호라면 true. 다음 로그인 때 본인 비밀번호로 바꿔야 한다. */
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    version: version(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const reservations = pgTable(
  "reservations",
  {
    id: text("id").primaryKey(),
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    partySize: integer("party_size").notNull(),
    startsAt: at("starts_at").notNull(),
    memo: text("memo"),
    status: text("status").$type<ReservationStatus>().notNull(),
    createdAt: at("created_at").notNull(),
    arrivedAt: at("arrived_at"),
    closedAt: at("closed_at"),
    version: version(),
    /** 배정한 테이블. 없으면 직원이 '배정 안 함'으로 받은 예약 */
    tableId: text("table_id").references(() => cafeTables.id),
    /** 받은 곳: staff(직원이 등록), online(손님이 홍보 사이트에서) */
    source: text("source").$type<ReservationSource>().notNull().default("staff"),
  },
  (t) => [index("reservations_cafe_starts_idx").on(t.cafeId, t.startsAt)],
);

export const waitlistEntries = pgTable(
  "waitlist_entries",
  {
    id: text("id").primaryKey(),
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    partySize: integer("party_size").notNull(),
    createdAt: at("created_at").notNull(),
    status: text("status").$type<WaitlistStatus>().notNull(),
    calledAt: at("called_at"),
    closedAt: at("closed_at"),
  },
  (t) => [index("waitlist_cafe_created_idx").on(t.cafeId, t.createdAt)],
);

/** 매장 키오스크(런처) 기기. 토큰 원문은 발급할 때 한 번만 보여주고, 여기에는 해시만 둔다. */
export const kioskDevices = pgTable(
  "kiosk_devices",
  {
    id: text("id").primaryKey(),
    cafeId: text("cafe_id")
      .notNull()
      .references(() => cafes.id),
    name: text("name").notNull(),
    /** SHA-256(토큰) 16진수 */
    tokenHash: text("token_hash").notNull(),
    /** 화면에서 기기를 구분하는 앞부분 (예: kio_ab12…) */
    tokenPrefix: text("token_prefix").notNull(),
    createdAt: at("created_at").notNull(),
    lastUsedAt: at("last_used_at"),
    revokedAt: at("revoked_at"),
  },
  (t) => [uniqueIndex("kiosk_devices_token_idx").on(t.tokenHash), index("kiosk_devices_cafe_idx").on(t.cafeId)],
);

/** 관리 작업의 변경 이력. 추가만 하고 고치거나 지우지 않는다. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    at: at("at").notNull(),
    actorId: text("actor_id")
      .notNull()
      .references(() => users.id),
    /** 작업할 때의 직원 이름 */
    actorName: text("actor_name").notNull(),
    action: text("action").$type<AuditAction>().notNull(),
    targetName: text("target_name").notNull(),
    cafeId: text("cafe_id").references(() => cafes.id),
    detail: text("detail"),
  },
  (t) => [index("audit_logs_at_idx").on(t.at)],
);

/** 요청 제한 카운터. 키마다 한 줄이고 시간 구간이 지나면 다시 센다. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStartedAt: at("window_started_at").notNull(),
});

/** 로그인 연속 실패 기록 (이메일별). 성공하면 지운다. */
export const loginAttempts = pgTable("login_attempts", {
  /** 소문자로 맞춘 이메일 */
  email: text("email").primaryKey(),
  failures: integer("failures").notNull(),
  lastFailedAt: at("last_failed_at").notNull(),
  lockedUntil: at("locked_until"),
});
