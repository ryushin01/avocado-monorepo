import { byGameName } from "@/server/games/repository";
import { TZDate } from "@date-fns/tz";
import { addDays } from "date-fns/addDays";
import { subDays } from "date-fns/subDays";
import { and, gte, inArray, lt } from "drizzle-orm";

import type { Database } from "@/db/index";
import { toCafe, toGame, toInventoryItem, toPlay } from "@/db/mappers";
import { cafes as cafeTable, games as gameTable, inventoryItems, playSessions } from "@/db/schema";
import { DAY, inKst, KST_ZONE, minutesBetween, startOfKstDay, toKstDate } from "@/shared/lib/kst-time";
import type { Cafe } from "@/entities/cafe";
import type { BoardGame } from "@/entities/game";
import type { InventoryItem } from "@/entities/inventory";
import type { PlaySession } from "@/entities/play";

import type { CafeStats, GameTurnover, HeatmapCell, StatPeriod, StatsSummary } from "@/entities/stat";
import { WEEKDAYS } from "@/entities/stat";

const HOUR = 3_600_000;

// 평균. 값이 없으면 null.
const average = (values: number[]) => (values.length === 0 ? null : values.reduce((s, v) => s + v, 0) / values.length);

const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

// 반납한 기록의 이용 시간(분).
const durations = (plays: PlaySession[]) =>
  plays.flatMap((p) => (p.returnedAt ? [minutesBetween(p.startedAt, p.returnedAt)] : []));

// 한국 시간 기준 요일(0=일)과 시(0~23).
// 한국은 서머타임이 없어 하루가 늘 24시간입니다. 그래서 TZDate는 기준 0시에 한 번만 만들고, 기록마다는 거기서 지난
// 시간으로 셉니다(기록마다 TZDate를 만들면 13만 건에서 몇 초 걸립니다).
function kstWeekdayHourFrom(midnight: number) {
  const weekday = new TZDate(midnight, KST_ZONE).getDay();
  return (iso: string) => {
    const offset = Date.parse(iso) - midnight;
    const days = Math.floor(offset / DAY);
    return { weekday: (((weekday + days) % 7) + 7) % 7, hour: Math.floor((offset - days * DAY) / HOUR) };
  };
}

// 백엔드가 정해지면 이 인터페이스의 API 구현체로 교체합니다. 집계는 백엔드에서 하는 편이 낫습니다.
export interface StatsRepository {
  summarize(cafeIds: string[], period: StatPeriod, now: Date): Promise<StatsSummary>;
}

export function createStatsRepository(database: Database): StatsRepository {
  return {
    // cafeIds 매장들의 통계. 이번 기간은 now의 한국 날짜 기준 어제까지 period일, 지난 기간은 그 앞 period일입니다(오늘은 아직 끝나지 않아 비교에서 뺍니다).
    async summarize(cafeIds, period, now) {
      const { from, to } = statWindow(period, now);
      const data = await loadStatsData(database, cafeIds, new Date(from), new Date(to));
      return summarizeStats(data, cafeIds, period, now);
    },
  };
}

// 통계 계산에 쓰는 행(loadStatsData가 읽습니다).
export type StatsData = {
  plays: PlaySession[];
  inventory: InventoryItem[];
  games: BoardGame[];
  cafes: Cafe[];
};

// 지난 기간 시작부터 오늘 0시(제외)까지.
function statWindow(period: StatPeriod, now: Date) {
  const to = startOfKstDay(now.getTime());
  return { from: subDays(to, 2 * period, { in: inKst }).getTime(), to };
}

// 같은 키끼리 모읍니다. 배열을 복사하지 않고 넣어 기록이 많아도 한 번에 끝납니다.
function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

// 읽어 온 행으로 통계를 계산합니다(DB와 무관한 순수 함수).
// 기록이 수십만 건이어도 멈추지 않도록 Math.min(...배열)처럼 인수를 펼치지 않습니다(약 12만 개부터 RangeError).
export function summarizeStats(db: StatsData, cafeIds: string[], period: StatPeriod, now: Date): StatsSummary {
  const scope = new Set(cafeIds);
  // 오늘 0시(제외)
  const to = startOfKstDay(now.getTime());
  const from = subDays(to, period, { in: inKst }).getTime();
  const prevFrom = subDays(from, period, { in: inKst }).getTime();

  // 조회할 매장의 기록만 남깁니다.
  const inScope = db.plays.filter((p) => scope.has(p.cafeId));
  // [start, end) 사이에 시작한 기록.
  const between = (start: number, end: number) =>
    inScope.filter((p) => {
      const t = Date.parse(p.startedAt);
      return t >= start && t < end;
    });
  const current = between(from, to);
  const previous = between(prevFrom, from);

  // 기록이 기간의 몇 번째 날인지.
  const dayIndex = (iso: string, start: number) => Math.floor((Date.parse(iso) - start) / DAY);
  // 기간의 날마다 이용 횟수를 셉니다.
  const countByDay = (plays: PlaySession[], start: number) => {
    const counts = Array.from({ length: period }, () => 0);
    for (const p of plays) counts[dayIndex(p.startedAt, start)]++;
    return counts;
  };
  const currentDaily = countByDay(current, from);
  const previousDaily = countByDay(previous, prevFrom);
  // 일별(이번 기간 i번째 날 ↔ 지난 기간 i번째 날)
  const daily = currentDaily.map((count, i) => ({
    date: toKstDate(addDays(from, i, { in: inKst }).getTime()),
    current: count,
    previous: previousDaily[i],
  }));

  // 요일 × 시간대
  const kstWeekdayHour = kstWeekdayHourFrom(to);
  const cellCounts = new Map<string, number>();
  // 이번 기간 기록을 (요일, 시)칸에 센다.
  for (const p of current) {
    const { weekday, hour } = kstWeekdayHour(p.startedAt);
    const key = `${weekday}:${hour}`;
    cellCounts.set(key, (cellCounts.get(key) ?? 0) + 1);
  }
  // 기록이 있는 시간대만 보여 줍니다. 기록이 없으면 12~23시.
  let minHour = 24;
  let maxHour = -1;
  // 전체 기록에서 가장 이른·늦은 시각을 구합니다.
  for (const p of inScope) {
    const { hour } = kstWeekdayHour(p.startedAt);
    if (hour < minHour) minHour = hour;
    if (hour > maxHour) maxHour = hour;
  }
  // 기록이 없으면 기본 12~23시.
  if (maxHour < 0) [minHour, maxHour] = [12, 23];
  // 가장 이른 시~가장 늦은 시의 목록.
  const hours = Array.from({ length: maxHour - minHour + 1 }, (_, i) => minHour + i);
  // 요일×시간 칸을 모두 만들고, 기록이 없는 칸은 0으로 채웁니다.
  const cells: HeatmapCell[] = WEEKDAYS.flatMap((weekday) =>
    hours.map((hour) => ({ weekday, hour, count: cellCounts.get(`${weekday}:${hour}`) ?? 0 })),
  );

  // 게임 회전율: 범위 안 매장의 보유 박스(폐기 제외) 대비 이용 횟수
  const games = new Map(db.games.map((g) => [g.id, g]));
  // 게임별 보유 박스 수(폐기 제외).
  const boxesByGame = new Map<string, number>();
  for (const item of db.inventory) {
    // 범위 밖 매장이나 폐기한 재고는 건너뜁니다.
    if (!scope.has(item.cafeId) || item.status === "retired") continue;
    boxesByGame.set(item.gameId, (boxesByGame.get(item.gameId) ?? 0) + item.quantity);
  }
  const playsByGame = groupBy(current, (p) => p.gameId);
  const turnover: GameTurnover[] = [...boxesByGame]
    .flatMap(([gameId, boxes]) => {
      // 카탈로그에 없는 게임은 건너뜁니다.
      const game = games.get(gameId);
      if (!game) return [];
      const plays = playsByGame.get(gameId) ?? [];
      return [
        {
          game: { ...game },
          boxes,
          plays: plays.length,
          // 박스 하나당 이용 횟수(소수 첫째 자리).
          playsPerBox: Math.round((plays.length / boxes) * 10) / 10,
          // 반납한 기록들의 평균 이용 시간(분).
          averageMinutes: round1(average(durations(plays))),
        },
      ];
    })
    // 박스당 이용이 많은 순, 같으면 이름순.
    .sort((a, b) => b.playsPerBox - a.playsPerBox || byGameName(a.game, b.game));

  // 매장 비교: 매장마다 전체 기록을 다시 훑지 않도록 한 번에 나눠 둡니다.
  const cafeById = new Map(db.cafes.map((c) => [c.id, c]));
  // 매장별로 이번·지난 기간 기록을 미리 나눕니다.
  const currentByCafe = groupBy(current, (p) => p.cafeId);
  const previousByCafe = groupBy(previous, (p) => p.cafeId);
  const boxesByCafe = new Map<string, number>();
  for (const item of db.inventory) {
    if (item.status === "retired") continue;
    boxesByCafe.set(item.cafeId, (boxesByCafe.get(item.cafeId) ?? 0) + item.quantity);
  }
  const cafes: CafeStats[] = cafeIds.flatMap((cafeId) => {
    const cafe = cafeById.get(cafeId);
    if (!cafe) return [];
    // 이 매장의 이번 기간 기록.
    const mine = currentByCafe.get(cafeId) ?? [];
    const boxes = boxesByCafe.get(cafeId) ?? 0;
    return [
      {
        cafeId,
        cafeName: cafe.name,
        plays: {
          current: mine.length,
          previous: previousByCafe.get(cafeId)?.length ?? 0,
        },
        averageMinutes: round1(average(durations(mine))),
        // 박스가 없으면 0으로 두어 0으로 나누지 않게 합니다.
        playsPerBox: boxes === 0 ? 0 : Math.round((mine.length / boxes) * 10) / 10,
        // 매장의 일별 이용 횟수(작은 추이선).
        daily: countByDay(mine, from),
      },
    ];
  });

  return {
    period,
    current: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    previous: { from: new Date(prevFrom).toISOString(), to: new Date(from).toISOString() },
    kpis: {
      // 이번·지난 기간의 핵심 지표.
      plays: { current: current.length, previous: previous.length },
      // 하루 평균 = 이용 횟수 ÷ 기간 일수.
      dailyAverage: {
        current: Math.round((current.length / period) * 10) / 10,
        previous: Math.round((previous.length / period) * 10) / 10,
      },
      averageMinutes: {
        current: round1(average(durations(current))),
        previous: round1(average(durations(previous))),
      },
      averagePlayers: {
        current: round1(average(current.map((p) => p.playerCount))),
        previous: round1(average(previous.map((p) => p.playerCount))),
      },
    },
    daily,
    heatmap: { hours, cells, max: cells.reduce((m, c) => Math.max(m, c.count), 0) },
    turnover,
    cafes,
  };
}

// 통계에 필요한 행만 읽습니다: 범위 매장의 두 기간 이용 기록, 재고, 게임, 매장.
async function loadStatsData(db: Database, cafeIds: string[], from: Date, to: Date): Promise<StatsData> {
  if (cafeIds.length === 0) return { plays: [], inventory: [], games: [], cafes: [] };
  const [plays, inventory, games, cafes] = await Promise.all([
    db
      .select()
      .from(playSessions)
      .where(
        and(inArray(playSessions.cafeId, cafeIds), gte(playSessions.startedAt, from), lt(playSessions.startedAt, to)),
      ),
    db.select().from(inventoryItems).where(inArray(inventoryItems.cafeId, cafeIds)),
    db.select().from(gameTable),
    db.select().from(cafeTable).where(inArray(cafeTable.id, cafeIds)),
  ]);
  return {
    plays: plays.map(toPlay),
    inventory: inventory.map(toInventoryItem),
    games: games.map(toGame),
    cafes: cafes.map(toCafe),
  };
}
