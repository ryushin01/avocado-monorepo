import { and, eq, ne, or, sql } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { toUser } from "@/db/mappers";
import { cafes, users } from "@/db/schema";
import { nextVersion } from "@/db/version";
import type { User, UserInput } from "@/entities/user";

// - duplicate-email: 다른 직원이 이미 쓰는 이메일
// - cafe-unavailable: 없거나 폐점한 매장에 스태프를 배정함
// - self: 자기 자신의 역할을 바꾸거나 퇴사 처리함
// - last-admin: 재직 중인 마지막 관리자를 없앰
// - changed: 수정 폼을 연 뒤 다른 관리자가 먼저 고치거나 퇴사·복직 처리함
export type UserSaveError = "not-found" | "duplicate-email" | "cafe-unavailable" | "self" | "last-admin" | "changed";

// 백엔드를 바꾸면 이 인터페이스의 구현만 교체합니다.
export interface UserRepository {
  list(): Promise<User[]>;
  get(id: string): Promise<User | null>;
  // 로그인 확인용: 이메일(대소문자 무시)로 직원과 비밀번호 해시를 찾습니다.
  findForLogin(email: string): Promise<{ user: User; passwordHash: string | null } | null>;
  create(input: UserInput, passwordHash: string): Promise<User | UserSaveError>;
  // actorId: 수정하는 사람. 자기 역할은 바꿀 수 없습니다. passwordHash를 주면 비밀번호도 바꿉니다.
  // version: 수정 폼을 연 시점의 버전. 그사이 바뀌었으면 덮어쓰지 않고 "changed"입니다.
  update(
    id: string,
    input: UserInput,
    actorId: string,
    version: number,
    passwordHash?: string,
  ): Promise<User | UserSaveError>;
  // 퇴사(false)·복직(true). 자기 자신은 퇴사 처리할 수 없습니다.
  setActive(id: string, active: boolean, actorId: string): Promise<User | UserSaveError>;
  // 본인이 비밀번호를 바꿉니다. 임시 비밀번호 표시도 지웁니다.
  changeOwnPassword(id: string, passwordHash: string): Promise<boolean>;
}

// 재직 중인 직원 먼저, 같으면 관리자 먼저·이름순.
const byUserOrder = (a: User, b: User) =>
  Number(b.active) - Number(a.active) ||
  Number(a.role !== "admin") - Number(b.role !== "admin") ||
  a.name.localeCompare(b.name, "ko");

// 관리자는 모든 매장을 관리하므로 소속 매장을 두지 않습니다.
const normalize = (user: User): User => (user.role === "admin" ? { ...user, cafeId: undefined } : user);

export function createUserRepository(db: Database): UserRepository {
  const emailTaken = async (q: Database, email: string, exceptId?: string) =>
    (
      await q
        .select({ id: users.id })
        .from(users)
        .where(and(sql`lower(${users.email}) = ${email.toLowerCase()}`, exceptId ? ne(users.id, exceptId) : undefined))
    ).length > 0;
  const openCafe = async (q: Database, cafeId?: string) =>
    Boolean(cafeId) &&
    (
      await q
        .select({ id: cafes.id })
        .from(cafes)
        .where(and(eq(cafes.id, cafeId!), eq(cafes.status, "open")))
    ).length > 0;
  // 고칠 직원과 재직 중인 관리자 줄을 한 번에 id 순서로 잠급니다. 직원을 고치는 트랜잭션은 모두 이것부터 해서,
  // 두 관리자가 동시에 서로를 퇴사·강등해도 둘 다 "다른 관리자가 있다"고 보고 관리자가 0명이 되지 않게 합니다.
  // 대상 직원도 같은 쿼리·같은 순서로 잠가, 그사이 관리자로 바뀐 직원 때문에 잠그는 순서가 엇갈려 교착되지 않게 합니다.
  const lockForChange = async (q: Database, id: string) => {
    const rows = await q
      .select()
      .from(users)
      .where(or(eq(users.id, id), and(eq(users.active, true), eq(users.role, "admin"))))
      .orderBy(users.id)
      .for("update");
    const target = rows.find((row) => row.id === id);
    return {
      target: target ? toUser(target) : null,
      activeAdmins: rows.filter((row) => row.active && row.role === "admin").map((row) => row.id),
    };
  };

  // 바뀐 뒤의 user가 규칙에 맞는지 봅니다. activeAdmins: 잠근 재직 중 관리자 id(lockForChange).
  async function check(
    q: Database,
    before: User | undefined,
    after: User,
    activeAdmins: string[],
    actorId?: string,
  ): Promise<UserSaveError | null> {
    // 같은 이메일을 쓰는 다른 직원이 있으면 거절.
    if (await emailTaken(q, after.email, before?.id)) return "duplicate-email";
    // 자기 자신에 대한 변경이면
    if (before && before.id === actorId) {
      // 자기 역할을 바꾸거나 스스로 퇴사 처리할 수 없습니다.
      if (after.role !== before.role || !after.active) return "self";
    }
    // 이 변경으로 재직 중인 관리자 자리가 사라지는지.
    const losesAdmin = before?.role === "admin" && before.active && (after.role !== "admin" || !after.active);
    // 다른 재직 관리자가 한 명도 없으면 마지막 관리자라 거절.
    if (losesAdmin && !activeAdmins.some((adminId) => adminId !== before.id)) return "last-admin";
    // 스태프의 소속 매장은 운영 중이어야 합니다. 이미 폐점한 매장의 퇴사자는 그대로 둘 수 있습니다.
    const cafeChanged = after.cafeId !== before?.cafeId || (after.active && !before?.active);
    if (after.role === "staff" && after.active && cafeChanged && !(await openCafe(q, after.cafeId))) {
      return "cafe-unavailable";
    }
    return null;
  }

  // 관리자가 정해 준 비밀번호(등록·재설정)는 임시로 보고, 다음 로그인 때 본인이 바꾸게 합니다.
  // 자기 비밀번호를 직원 관리에서 바꾼 경우는 임시가 아닙니다.
  const save = (u: User, passwordHash?: string, temporary = true) => ({
    name: u.name,
    email: u.email,
    role: u.role,
    cafeId: u.cafeId ?? null,
    active: u.active,
    ...(passwordHash ? { passwordHash, mustChangePassword: temporary } : {}),
  });

  return {
    async list() {
      // 재직 중인 직원·관리자·이름순으로 정렬해 돌려줍니다.
      return (await db.select().from(users)).map(toUser).sort(byUserOrder);
    },

    async get(id) {
      const [row] = await db.select().from(users).where(eq(users.id, id));
      return row ? toUser(row) : null;
    },

    async findForLogin(email) {
      const [row] = await db
        .select()
        .from(users)
        // 대소문자를 무시하고 이메일로 찾습니다.
        .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`);
      return row ? { user: toUser(row), passwordHash: row.passwordHash } : null;
    },

    async create(input, passwordHash) {
      // 버전은 DB가 시퀀스에서 정하므로 여기 값(0)은 저장에 쓰이지 않습니다.
      // 관리자면 소속 매장을 비웁니다.
      const user = normalize({ ...input, id: newId("u"), active: true, version: 0 });
      // 새 직원은 관리자를 줄이지 않으므로 관리자 줄을 잠그지 않습니다.
      const error = await check(db, undefined, user, []);
      if (error) return error;
      // id를 새로 만들어 저장하고 임시 비밀번호로 표시합니다.
      const [row] = await db
        .insert(users)
        .values({ id: user.id, ...save(user, passwordHash) })
        .returning();
      return toUser(row);
    },

    async update(id, input, actorId, version, passwordHash) {
      return db.transaction(async (tx) => {
        // 직원 줄과 관리자 줄을 먼저 잠급니다.
        const { target: before, activeAdmins } = await lockForChange(tx, id);
        if (!before) return "not-found" as const;
        // 폼을 연 뒤 다른 관리자가 고쳤으면 거절.
        if (before.version !== version) return "changed" as const;
        // 폼 값으로 덮되, 역할을 바꾸면 소속 매장 규칙을 다시 적용합니다.
        const after = normalize({ ...before, cafeId: undefined, ...input, id });
        const error = await check(tx, before, after, activeAdmins, actorId);
        if (error) return error;
        const [row] = await tx
          .update(users)
          // 본인이 아니면 임시 비밀번호로 표시합니다(본인이 직접 바꾼 경우는 임시가 아님).
          .set({ ...save(after, passwordHash, id !== actorId), version: nextVersion() })
          .where(eq(users.id, id))
          .returning();
        return toUser(row);
      });
    },

    async setActive(id, active, actorId) {
      return db.transaction(async (tx) => {
        const { target: before, activeAdmins } = await lockForChange(tx, id);
        if (!before) return "not-found" as const;
        const error = await check(tx, before, { ...before, active }, activeAdmins, actorId);
        if (error) return error;
        const [row] = await tx
          .update(users)
          // 재직 여부도 수정 폼이 함께 저장하는 값이라, 열려 있던 수정 폼이 이 변경을 덮지 않게 버전을 올립니다.
          .set({ active, version: nextVersion() })
          .where(eq(users.id, id))
          .returning();
        return toUser(row);
      });
    },

    async changeOwnPassword(id, passwordHash) {
      const rows = await db
        .update(users)
        // 바꾼 뒤에는 임시 비밀번호 표시를 지웁니다.
        .set({ passwordHash, mustChangePassword: false })
        .where(eq(users.id, id))
        .returning({ id: users.id });
      return rows.length > 0;
    },
  };
}
