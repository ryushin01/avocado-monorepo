// DB 행 ↔ 도메인 타입. 도메인은 시각을 ISO 문자열, 빈 값을 undefined로 다룹니다.
import type { AuditEntry } from "@/entities/audit";
import type { User } from "@/entities/user";
import type { Cafe, CafeTable } from "@/entities/cafe";
import type { BoardGame } from "@/entities/game";
import type { InventoryItem } from "@/entities/inventory";
import type { PlaySession } from "@/entities/play";
import type { Reservation } from "@/entities/reservation";
import type { WaitlistEntry } from "@/entities/waitlist";

import { omit } from "@/shared/lib/omit";

import type { schema } from "./index";

// 표 하나에서 읽은 행의 타입.
type Row<T extends { $inferSelect: unknown }> = T["$inferSelect"];
// 새로 넣는 행(시드·테스트). 버전(시퀀스)과 예약의 받은 곳(staff)은 DB 기본값을 씁니다.
export type New<T extends { version: number }> = Omit<T, "version" | "source"> & { version?: number } & (T extends {
    source: infer S;
  }
    ? { source?: S }
    : unknown);
// 표 하나에 넣을 행의 타입.
type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

// Date ↔ ISO 문자열, null → undefined 변환 도우미.
const iso = (d: Date | null) => (d ? d.toISOString() : undefined);
const date = (s: string | undefined) => (s ? new Date(s) : null);
const opt = <T>(v: T | null) => v ?? undefined;

export const toCafe = (r: Row<typeof schema.cafes>): Cafe => ({
  id: r.id,
  name: r.name,
  region: r.region,
  address: opt(r.address),
  phone: opt(r.phone),
  openedAt: r.openedAt,
  status: r.status,
  closedAt: iso(r.closedAt),
  version: r.version,
});
export const fromCafe = (c: New<Cafe>): Insert<typeof schema.cafes> => ({
  ...c,
  address: c.address ?? null,
  phone: c.phone ?? null,
  closedAt: date(c.closedAt),
});

export const toGame = (r: Row<typeof schema.games>): BoardGame => ({
  id: r.id,
  bggId: opt(r.bggId),
  name: r.name,
  englishName: opt(r.englishName),
  imageUrl: opt(r.imageUrl),
  thumbnailUrl: opt(r.thumbnailUrl),
  categories: r.categories,
  minPlayers: r.minPlayers,
  maxPlayers: r.maxPlayers,
  playTimeMin: r.playTimeMin,
  playTimeMax: r.playTimeMax,
  difficulty: r.difficulty,
  createdAt: r.createdAt.toISOString(),
  version: r.version,
});
export const fromGame = (g: New<BoardGame>): Insert<typeof schema.games> => ({
  ...g,
  bggId: g.bggId ?? null,
  englishName: g.englishName ?? null,
  imageUrl: g.imageUrl ?? null,
  thumbnailUrl: g.thumbnailUrl ?? null,
  createdAt: new Date(g.createdAt),
});

export const toInventoryItem = (r: Row<typeof schema.inventoryItems>): InventoryItem => ({
  cafeId: r.cafeId,
  gameId: r.gameId,
  quantity: r.quantity,
  status: r.status,
  updatedAt: r.updatedAt.toISOString(),
  version: r.version,
});
export const fromInventoryItem = (i: New<InventoryItem>): Insert<typeof schema.inventoryItems> => ({
  ...i,
  updatedAt: new Date(i.updatedAt),
});

export const toPlay = (r: Row<typeof schema.playSessions>): PlaySession => ({
  id: r.id,
  cafeId: r.cafeId,
  gameId: r.gameId,
  startedAt: r.startedAt.toISOString(),
  returnedAt: iso(r.returnedAt),
  playerCount: r.playerCount,
  table: opt(r.table),
});
export const fromPlay = (p: PlaySession): Insert<typeof schema.playSessions> => ({
  ...p,
  startedAt: new Date(p.startedAt),
  returnedAt: date(p.returnedAt),
  table: p.table ?? null,
});

export const toUser = (r: Row<typeof schema.users>): User => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  cafeId: opt(r.cafeId),
  active: r.active,
  mustChangePassword: r.mustChangePassword,
  version: r.version,
});

// tableLabel: 목록에서 함께 읽은 배정 테이블 이름.
export const toReservation = (r: Row<typeof schema.reservations>, tableLabel?: string | null): Reservation => ({
  id: r.id,
  cafeId: r.cafeId,
  name: r.name,
  phone: r.phone,
  partySize: r.partySize,
  startsAt: r.startsAt.toISOString(),
  memo: opt(r.memo),
  status: r.status,
  createdAt: r.createdAt.toISOString(),
  arrivedAt: iso(r.arrivedAt),
  closedAt: iso(r.closedAt),
  version: r.version,
  source: r.source,
  tableId: opt(r.tableId),
  tableLabel: opt(tableLabel ?? null),
});
// 테이블 이름(tableLabel)은 목록에서 함께 읽는 값이라 저장하지 않습니다.
export const fromReservation = (r: New<Reservation>): Insert<typeof schema.reservations> => ({
  ...omit(r, "tableLabel"),
  tableId: r.tableId ?? null,
  startsAt: new Date(r.startsAt),
  memo: r.memo ?? null,
  createdAt: new Date(r.createdAt),
  arrivedAt: date(r.arrivedAt),
  closedAt: date(r.closedAt),
});

export const toWaitlistEntry = (r: Row<typeof schema.waitlistEntries>): WaitlistEntry => ({
  id: r.id,
  cafeId: r.cafeId,
  number: r.number,
  name: r.name,
  phone: r.phone,
  partySize: r.partySize,
  createdAt: r.createdAt.toISOString(),
  status: r.status,
  calledAt: iso(r.calledAt),
  closedAt: iso(r.closedAt),
});
export const fromWaitlistEntry = (e: WaitlistEntry): Insert<typeof schema.waitlistEntries> => ({
  ...e,
  createdAt: new Date(e.createdAt),
  calledAt: date(e.calledAt),
  closedAt: date(e.closedAt),
});

export const toAuditEntry = (r: Row<typeof schema.auditLogs>, cafeName: string | null): AuditEntry => ({
  id: r.id,
  at: r.at.toISOString(),
  actorId: r.actorId,
  actorName: r.actorName,
  action: r.action,
  targetName: r.targetName,
  cafeId: opt(r.cafeId),
  cafeName: opt(cafeName),
  detail: opt(r.detail),
});

export const toCafeTable = (r: Row<typeof schema.cafeTables>): CafeTable => ({
  id: r.id,
  cafeId: r.cafeId,
  label: r.label,
  seats: r.seats,
  active: r.active,
});
