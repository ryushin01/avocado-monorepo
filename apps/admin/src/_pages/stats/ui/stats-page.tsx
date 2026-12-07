import { CalendarDays, Clock, Timer, Users } from "lucide-react";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@avocado/ui/components/card";
import { Skeleton } from "@avocado/ui/components/skeleton";

import { PageHeading } from "@/widgets/app-shell";
import { ListEmpty } from "@/shared/ui/list-empty";
import { CafeComparisonTable } from "./cafe-comparison-table";
import { KpiTile } from "./kpi-tile";
import { TrendChart } from "./trend-chart";
import { TurnoverTable } from "./turnover-table";
import { UsageHeatmap } from "./usage-heatmap";
import { formatShortDate } from "@/shared/lib/format";
import { ALL_CAFES, StatsFilters } from "./stats-filters";
import { getCurrentUser } from "@/server/auth/current-user";
import { visibleCafes } from "@/entities/user";
import { listCafes } from "@/server/cafes/data";
import { firstParam } from "@/shared/lib/search-params";
import { toKstDate } from "@/shared/lib/kst-time";
import { getStats } from "@/server/stats/data";
import { parseStatPeriod } from "@/entities/stat";

// 많이 쓰인 게임·거의 안 쓰인 게임 표에 보일 줄 수.
const TURNOVER_ROWS = 10;

// 통계 화면: 기간·매장 조건에 맞춰 KPI, 추이, 시간대 분포, 게임 회전율, 매장 비교를 보여 줍니다.
export default function StatsPage({ searchParams }: PageProps<"/stats">) {
  return (
    <Suspense fallback={<StatsSkeleton />}>
      <StatsContent searchParams={searchParams} />
    </Suspense>
  );
}

// 불러오는 동안 KPI 칸 4개와 큰 영역의 자리를 잡는 뼈대입니다.
function StatsSkeleton() {
  return (
    <>
      <PageHeading icon="stats" title="통계" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </>
  );
}

// 통계 본문. 사용자·매장을 읽으므로 Suspense 안에서 그립니다.
async function StatsContent({ searchParams }: Pick<PageProps<"/stats">, "searchParams">) {
  const [params, user, cafes] = await Promise.all([searchParams, getCurrentUser(), listCafes()]);
  const allowed = visibleCafes(user, cafes);
  if (allowed.length === 0) {
    return (
      <>
        <PageHeading icon="stats" title="통계" />
        <ListEmpty
          title="볼 수 있는 매장이 없습니다"
          description="소속 매장이 없거나 폐점했습니다. 관리자에게 문의해주세요."
        />
      </>
    );
  }

  // 관리자는 전체 또는 매장 하나, 스태프는 요청과 관계없이 소속 매장
  const isAdmin = user.role === "admin";
  const requested = firstParam(params.cafe);
  const picked = isAdmin ? allowed.find((c) => c.id === requested) : allowed[0];
  const scope = picked ? [picked] : allowed;
  const period = parseStatPeriod(params);
  // 선택한 매장·기간의 통계를 읽습니다.
  const stats = await getStats(
    scope.map((c) => c.id),
    period,
  );

  const lastDay = toKstDate(Date.parse(stats.current.to) - 1);
  const firstDay = toKstDate(Date.parse(stats.current.from));
  const comparedTo = `그 전 ${period}일`;
  const turnoverMax = stats.turnover[0]?.playsPerBox ?? 0;
  const least = [...stats.turnover].reverse().slice(0, TURNOVER_ROWS);

  return (
    <>
      <PageHeading
        icon="stats"
        title="통계"
        description={`${picked?.name ?? (isAdmin ? "전체 매장" : scope[0].name)} · ${formatShortDate(firstDay)} ~ ${formatShortDate(lastDay)} (어제까지 ${period}일)을 그 전 ${period}일과 비교합니다.`}
      />
      <StatsFilters
        period={period}
        cafe={picked && isAdmin ? picked.id : ALL_CAFES}
        cafes={isAdmin ? allowed.map((c) => ({ value: c.id, label: c.name })) : undefined}
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiTile
          label="이용 횟수"
          icon={Timer}
          value={stats.kpis.plays.current}
          previous={stats.kpis.plays.previous}
          unit="회"
          upIsGood
          comparedTo={comparedTo}
          trend={{
            current: stats.daily.map((d) => d.current),
            previous: stats.daily.map((d) => d.previous),
          }}
        />
        <KpiTile
          label="하루 평균 이용"
          icon={CalendarDays}
          value={stats.kpis.dailyAverage.current}
          previous={stats.kpis.dailyAverage.previous}
          unit="회"
          upIsGood
          comparedTo={comparedTo}
        />
        <KpiTile
          label="평균 이용 시간"
          icon={Clock}
          value={stats.kpis.averageMinutes.current}
          previous={stats.kpis.averageMinutes.previous}
          unit="분"
          comparedTo={comparedTo}
        />
        <KpiTile
          label="평균 인원"
          icon={Users}
          value={stats.kpis.averagePlayers.current}
          previous={stats.kpis.averagePlayers.previous}
          unit="명"
          comparedTo={comparedTo}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>일별 이용 추이</CardTitle>
          <CardDescription>
            날마다 이용을 시작한 횟수입니다. 점선은 그 전 {period}일의 같은 순서 날입니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TrendChart data={stats.daily} period={period} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>요일·시간대별 이용</CardTitle>
          <CardDescription>
            언제 손님이 몰리는지 보여줍니다(한국 시간, 이용 시작 기준). 직원 배치에 참고하세요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UsageHeatmap {...stats.heatmap} />
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>많이 이용된 게임</CardTitle>
            <CardDescription>
              보유 박스 하나가 기간 동안 이용된 횟수(폐기 제외)입니다. 박스를 늘릴 후보입니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TurnoverTable
              rows={stats.turnover.slice(0, TURNOVER_ROWS)}
              max={turnoverMax}
              caption="박스당 이용이 많은 게임"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>거의 이용되지 않은 게임</CardTitle>
            <CardDescription>
              박스당 이용이 적은 순입니다. 진열 위치를 바꾸거나 다른 매장으로 옮길 후보입니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TurnoverTable rows={least} max={turnoverMax} caption="박스당 이용이 적은 게임" />
          </CardContent>
        </Card>
      </div>

      {/* 전체 매장을 보고 있는 관리자에게만 매장 비교가 의미 있습니다. */}
      {isAdmin && !picked && (
        <Card>
          <CardHeader>
            <CardTitle>매장별 비교</CardTitle>
            <CardDescription>
              매장 이름을 누르면 그 매장만 봅니다. 추이선은 모든 매장이 같은 눈금을 씁니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CafeComparisonTable cafes={stats.cafes} period={period} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
