import { hasRole, type Role, type User } from "@/entities/user";

// 메뉴 항목마다 쓰는 아이콘 이름.
export type NavIcon =
  "dashboard" | "stats" | "cafes" | "games" | "inventory" | "plays" | "reservations" | "staff" | "audit";

// 사이드바 메뉴 한 항목. roles에 든 역할만 볼 수 있습니다.
export type NavItem = {
  title: string;
  href: string;
  icon: NavIcon;
  roles: readonly Role[];
};

// 메뉴 순서와 보이는 역할(관리자 전용: 매장·직원·변경 이력).
const NAV_ITEMS: readonly NavItem[] = [
  { title: "대시보드", href: "/", icon: "dashboard", roles: ["admin", "staff"] },
  { title: "통계", href: "/stats", icon: "stats", roles: ["admin", "staff"] },
  { title: "보드게임", href: "/games", icon: "games", roles: ["admin", "staff"] },
  {
    title: "재고 관리",
    href: "/inventory",
    icon: "inventory",
    roles: ["admin", "staff"],
  },
  { title: "이용 기록", href: "/plays", icon: "plays", roles: ["admin", "staff"] },
  {
    title: "예약·대기",
    href: "/reservations",
    icon: "reservations",
    roles: ["admin", "staff"],
  },
  { title: "매장 관리", href: "/cafes", icon: "cafes", roles: ["admin"] },
  { title: "직원 관리", href: "/staff", icon: "staff", roles: ["admin"] },
  { title: "변경 이력", href: "/audit", icon: "audit", roles: ["admin"] },
];

// 직원의 역할에 맞는 메뉴만 돌려줍니다.
export function getNavItemsFor(user: Pick<User, "role">) {
  return NAV_ITEMS.filter((item) => hasRole(user, item.roles));
}

// 주소에 맞는 메뉴 항목. "/"는 정확히 같을 때만, 나머지는 그 주소로 시작하면 해당합니다.
export function findNavItem(pathname: string) {
  return NAV_ITEMS.find((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)));
}
