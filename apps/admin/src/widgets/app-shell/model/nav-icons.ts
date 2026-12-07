import {
  Boxes,
  CalendarClock,
  ChartLine,
  Dices,
  History,
  LayoutDashboard,
  Store,
  Timer,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { NavIcon } from "./navigation";

// 메뉴 항목 이름 → 아이콘.
export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  stats: ChartLine,
  games: Dices,
  inventory: Boxes,
  plays: Timer,
  reservations: CalendarClock,
  cafes: Store,
  staff: Users,
  audit: History,
};
