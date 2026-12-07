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

async function GamesContent({ searchParams }: Pick<PageProps<"/games">, "searchParams">) {
  const params = await searchParams;
  const filter = parseGameListFilter(params);
  const filterKey = JSON.stringify(filter);
  // 카탈로그는 누구나 보므로 로그인한 사람과 목록을 함께 받는다(편집 권한만 사람에 따라 다름).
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
      {/* key: URL이 바뀌면 툴바 입력값(defaultValue)을 URL과 다시 맞춘다 */}
      <ListToolbar key={filterKey} action="/games" values={filter} />
      <p className="text-sm text-muted-foreground">총 {first.total}개</p>

      {first.total === 0 ? (
        <ListEmpty />
      ) : (
        <>
          {/* 데스크톱(md 이상): 페이지 번호 */}
          <div className="hidden flex-col gap-4 md:flex">
            <CatalogTable games={current.items} canEdit={canEdit} filter={filter} />
            <ListPagination page={page} pageCount={pageCount} path="/games" params={filter} />
          </div>
          {/* 모바일: 무한 스크롤. 항상 첫 묶음부터 시작한다. */}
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
