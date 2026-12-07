import { Suspense } from "react";

import { PageHeading } from "@/widgets/app-shell";
import { ListEmpty, ListSkeleton } from "@/shared/ui/list-empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { ListToolbar } from "@/features/filter-list";
import { ActivePlayList } from "./active-play-list";
import { PlayHistoryInfiniteList } from "./play-history-infinite-list";
import { PlayHistoryTable } from "./play-history-table";
import { StartPlayDialog } from "./start-play-dialog";
import { getCurrentUser } from "@/server/auth/current-user";
import { resolveCafe, visibleCafes } from "@/entities/user";
import { listCafes } from "@/server/cafes/data";
import { firstParam } from "@/shared/lib/search-params";
import { loadPage } from "@/shared/lib/list";
import { listActivePlays, listPlayHistory } from "@/server/plays/data";
import { parsePlayHistoryFilter } from "@/entities/play/index.server";

// 이용 기록 화면: 지금 이용 중인 게임과 지난 기록(검색·쪽 나누기)을 한 매장 기준으로 보여 줍니다.
export default function PlaysPage({ searchParams }: PageProps<"/plays">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeading icon="plays" title="이용 기록" />
          <ListSkeleton />
        </>
      }
    >
      <PlaysContent searchParams={searchParams} />
    </Suspense>
  );
}

// 필요한 데이터를 받는 본문. 사용자·매장을 읽으므로 Suspense 안에서 그립니다.
async function PlaysContent({ searchParams }: Pick<PageProps<"/plays">, "searchParams">) {
  const params = await searchParams;
  const [user, cafes] = await Promise.all([getCurrentUser(), listCafes()]);
  // 스태프는 cafe 파라미터와 관계없이 소속 매장만 봅니다.
  const cafe = resolveCafe(user, cafes, firstParam(params.cafe));

  if (!cafe) {
    return (
      <>
        <PageHeading icon="plays" title="이용 기록" />
        <ListEmpty
          title="기록할 매장이 없습니다"
          description="소속 매장이 없거나 폐점했습니다. 관리자에게 문의해주세요."
        />
      </>
    );
  }

  const filter = parsePlayHistoryFilter(params);
  const listParams = { cafe: cafe.id, ...filter };
  const listKey = JSON.stringify(listParams);

  // 지금 이용 중인 목록과 지난 기록 쪽은 서로 기다리지 않게 함께 받습니다.
  const [active, { first, current, page, pageCount }] = await Promise.all([
    listActivePlays(cafe.id),
    loadPage(params, (range) => listPlayHistory(cafe.id, filter, range)),
  ]);

  // 관리자만 매장을 바꿔 볼 수 있습니다.
  const cafeOptions =
    user.role === "admin" ? visibleCafes(user, cafes).map((c) => ({ value: c.id, label: c.name })) : undefined;

  return (
    <>
      <PageHeading
        icon="plays"
        title={`이용 기록 · ${cafe.name}`}
        description="손님이 가져간 게임을 기록하고, 돌려받으면 반납 처리합니다."
        actions={<StartPlayDialog cafeId={cafe.id} cafeName={cafe.name} />}
      />
      {cafeOptions && (
        <ListToolbar
          key={`cafe:${cafe.id}`}
          label="매장 선택"
          action="/plays"
          values={{ cafe: cafe.id }}
          cafes={cafeOptions}
          showSearch={false}
          showCategory={false}
        />
      )}

      <section aria-labelledby="active-plays" className="flex flex-col gap-3">
        <h2 id="active-plays" className="text-lg font-semibold">
          지금 이용 중 <span className="text-muted-foreground tabular-nums">{active.plays.length}</span>
        </h2>
        <ActivePlayList plays={active.plays} now={active.now} />
      </section>

      <section aria-labelledby="play-history" className="flex flex-col gap-3">
        <h2 id="play-history" className="text-lg font-semibold">
          지난 기록
        </h2>
        <ListToolbar
          key={listKey}
          label="지난 기록 검색"
          action="/plays"
          values={listParams}
          hidden={{ cafe: cafeOptions ? cafe.id : undefined }}
          showCategory={false}
          showDate
        />
        <p className="text-sm text-muted-foreground">반납 {first.total}건</p>
        {first.total === 0 ? (
          <ListEmpty
            title="기록이 없습니다"
            description={
              filter.q || filter.date
                ? "검색어나 날짜를 바꿔서 다시 시도해보세요."
                : "반납한 이용 기록이 여기에 쌓입니다."
            }
          />
        ) : (
          <>
            {/* 데스크톱(md 이상): 쪽 번호로 넘깁니다. */}
            <div className="hidden flex-col gap-4 md:flex">
              <PlayHistoryTable plays={current.items} />
              <ListPagination page={page} pageCount={pageCount} path="/plays" params={listParams} />
            </div>
            {/* 모바일: 무한 스크롤. 항상 첫 묶음부터 시작합니다. */}
            <div className="md:hidden">
              <PlayHistoryInfiniteList
                key={listKey}
                cafeId={cafe.id}
                filter={filter}
                firstPage={first.items}
                total={first.total}
              />
            </div>
          </>
        )}
      </section>
    </>
  );
}
