import { Boxes, CalendarCheck, Dices, Store, Timer, Trash2, Wrench } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { CafeStatusChart } from "./cafe-status-chart";
import { CafeSummaryTable } from "./cafe-summary-table";
import { CategoryChart } from "./category-chart";
import { DistributionChart } from "./distribution-chart";
import { MaintenanceList } from "./maintenance-list";
import { PopularGamesChart } from "./popular-games-chart";
import { StatTile } from "./stat-tile";
import { PageHeading } from "@/widgets/app-shell";
import { buttonVariants } from "@avocado/ui/components/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@avocado/ui/components/card";
import { Skeleton } from "@avocado/ui/components/skeleton";
import { getCurrentUser } from "@/server/auth/current-user";
import { visibleCafes } from "@/entities/user";
import { listCafes } from "@/server/cafes/data";
import { summarizeInventory } from "@/server/inventory/data";
import { buildListHref } from "@/shared/lib/list";
import { getPopularityRanking, summarizePlayUsage } from "@/server/plays/data";

// 대시보드 화면. 숫자 요약, 인기 게임, 점검 중 목록, 분포 차트를 보여 줍니다.
export default function DashboardPage() {
  return (
    // 사용자·매장을 읽는 부분은 Suspense 안에서 그리고, 그동안 뼈대를 보여 줍니다.
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

// 불러오는 동안 요약 칸과 큰 영역의 자리를 잡는 뼈대(요약 칸 6개)입니다.
function DashboardSkeleton() {
  return (
    <>
      <PageHeading icon="dashboard" title="대시보드" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </>
  );
}

// 대시보드 본문: 필요한 집계를 한꺼번에 받아(워터폴 방지) 그립니다.
async function DashboardContent() {
  const [user, cafes] = await Promise.all([getCurrentUser(), listCafes()]);
  // 스태프는 소속 매장 하나만 봅니다.
  const scope = visibleCafes(user, cafes);
  const cafeIds = scope.map((c) => c.id);
  // 재고 요약·인기 순위·이용 현황을 동시에 읽어 대기 시간을 줄입니다.
  const [summary, week, month, usage] = await Promise.all([
    summarizeInventory(cafeIds),
    getPopularityRanking(cafeIds, "week"),
    getPopularityRanking(cafeIds, "month"),
    summarizePlayUsage(cafeIds),
  ]);
  const isAdmin = user.role === "admin";
  const { totals } = summary;
  const myCafe = isAdmin ? undefined : scope[0];

  return (
    <>
      <PageHeading
        icon="dashboard"
        title="대시보드"
        description={
          isAdmin
            ? `전체 ${totals.cafeCount}개 매장의 재고 현황입니다.`
            : `${myCafe?.name ?? "소속 매장"}의 재고 현황입니다.`
        }
      />

      {/* 관리자는 '운영 매장'을, 스태프는 '폐기'를 보여 칸 수를 맞춥니다. */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {isAdmin && <StatTile label="운영 매장" value={totals.cafeCount} unit="개" icon={Store} />}
        <StatTile
          label="보유 게임"
          value={totals.gameCount}
          unit="종"
          icon={Dices}
          hint={isAdmin ? "매장이 달라도 같은 게임은 한 번만 셉니다" : undefined}
        />
        <StatTile label="보유 박스" value={totals.boxCount} unit="개" icon={Boxes} hint="폐기 제외" />
        <StatTile label="점검 중" value={totals.maintenanceCount} unit="종" icon={Wrench} />
        {!isAdmin && <StatTile label="폐기" value={totals.retiredCount} unit="종" icon={Trash2} />}
        <StatTile label="지금 이용 중" value={usage.totals.inUse} unit="건" icon={Timer} />
        <StatTile
          label="오늘 이용"
          value={usage.totals.today}
          unit="회"
          icon={CalendarCheck}
          hint="오늘 0시부터 이용을 시작한 횟수"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>인기 게임 순위</CardTitle>
            <CardDescription>
              {isAdmin ? "전체 매장" : (myCafe?.name ?? "소속 매장")}에서 많이 이용된 게임 1~10위
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PopularGamesChart rankings={{ week, month }} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>최근 점검 중</CardTitle>
            <CardDescription>최근에 점검 중으로 바뀐 게임</CardDescription>
            {myCafe && totals.maintenanceCount > 0 && (
              <CardAction>
                <Link
                  href={buildListHref("/inventory", { status: "maintenance" })}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  전체 보기
                </Link>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            <MaintenanceList entries={summary.maintenance} showCafe={isAdmin} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>유형별 보유 게임</CardTitle>
            <CardDescription>폐기 제외. 여러 유형에 속한 게임은 각 유형에 모두 셉니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryChart data={summary.categories} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>인원수별 플레이 가능 게임</CardTitle>
            <CardDescription>폐기 제외. 손님 수에 맞는 게임이 몇 종인지 보여줍니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <DistributionChart data={summary.players} caption="인원수별 플레이 가능 게임" bucketHeader="인원" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>플레이 시간별 게임</CardTitle>
            <CardDescription>폐기 제외. 최소 플레이 시간 기준입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <DistributionChart data={summary.playTime} caption="플레이 시간별 게임" bucketHeader="최소 플레이 시간" />
          </CardContent>
        </Card>
      </div>

      {/* 매장별 비교는 모든 매장을 보는 관리자에게만 의미가 있습니다. */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>매장별 재고 상태</CardTitle>
            <CardDescription>
              매장마다 보유 게임이 어떤 상태인지 비교합니다. 정확한 수치는 아래 표에 있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CafeStatusChart cafes={summary.cafes} />
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>매장별 현황</CardTitle>
            <CardDescription>
              매장 이름을 누르면 재고 관리로, 이용 중 수를 누르면 이용 기록으로 이동합니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CafeSummaryTable cafes={summary.cafes} usage={usage.cafes} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
