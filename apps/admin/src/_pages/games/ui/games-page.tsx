import { Suspense } from "react";

import { CatalogInfiniteList } from "./catalog-infinite-list";
import { CatalogTable } from "./catalog-table";
import { CreateGameDialog } from "./create-game-dialog";
import { PageHeading } from "@/widgets/app-shell";
import { ListEmpty, ListSkeleton } from "@/shared/ui/list-empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { ListToolbar } from "@/features/filter-list";
import { getCurrentUser } from "@/server/auth/current-user";
import { canManageCatalog } from "@/entities/user";
import { listCatalog } from "@/server/games/data";
import { parseGameListFilter } from "@/entities/game/index.server";
import { loadPage } from "@/shared/lib/list";

// 게임 카탈로그 화면. 검색·정렬 상태는 주소에 있고, 목록은 쪽 단위(데스크톱)나 무한 스크롤(모바일)로 보여 줍니다.
export default function GamesPage({ searchParams }: PageProps<"/games">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeading icon="games" title="보드게임" />
          <ListSkeleton />
        </>
      }
    >
      <GamesContent searchParams={searchParams} />
    </Suspense>
  );
}

// 카탈로그는 누구나 보므로 로그인한 사람과 목록을 함께 받습니다(편집 권한만 사람에 따라 다름).
async function GamesContent({ searchParams }: Pick<PageProps<"/games">, "searchParams">) {
  const params = await searchParams;
  const filter = parseGameListFilter(params);
  const filterKey = JSON.stringify(filter);
  // 사용자와 카탈로그 한 쪽을 동시에 읽습니다.
  const [user, { first, current, page, pageCount }] = await Promise.all([
    getCurrentUser(),
    loadPage(params, (range) => listCatalog(filter, range)),
  ]);
  const canEdit = canManageCatalog(user);

  return (
    <>
      <PageHeading
        icon="games"
        title="보드게임"
        description="모든 매장이 함께 쓰는 게임 카탈로그입니다."
        actions={canEdit && <CreateGameDialog />}
      />
      {/* key: 주소가 바뀌면 툴바 입력값(defaultValue)을 주소와 다시 맞춥니다. */}
      <ListToolbar key={filterKey} action="/games" values={filter} />
      <p className="text-sm text-muted-foreground">총 {first.total}개</p>

      {first.total === 0 ? (
        <ListEmpty />
      ) : (
        <>
          {/* 데스크톱(md 이상): 쪽 번호로 넘깁니다. */}
          <div className="hidden flex-col gap-4 md:flex">
            <CatalogTable games={current.items} canEdit={canEdit} filter={filter} />
            <ListPagination page={page} pageCount={pageCount} path="/games" params={filter} />
          </div>
          {/* 모바일: 무한 스크롤. 항상 첫 묶음부터 시작합니다. */}
          <div className="md:hidden">
            <CatalogInfiniteList
              key={filterKey}
              filter={filter}
              firstPage={first.items}
              total={first.total}
              canEdit={canEdit}
            />
          </div>
        </>
      )}
    </>
  );
}
