import { Suspense } from "react";

import { AddInventoryDialog } from "./add-inventory-dialog";
import { InventoryInfiniteList } from "./inventory-infinite-list";
import { InventoryTable } from "./inventory-table";
import { PageHeading } from "@/widgets/app-shell";
import { ListEmpty, ListSkeleton } from "@/shared/ui/list-empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { ListToolbar } from "@/features/filter-list";
import { getCurrentUser } from "@/server/auth/current-user";
import { resolveCafe, visibleCafes } from "@/entities/user";
import { listCafes } from "@/server/cafes/data";
import { firstParam } from "@/shared/lib/search-params";
import { listInventory } from "@/server/inventory/data";
import { parseInventoryFilter } from "@/entities/inventory/index.server";
import { loadPage } from "@/shared/lib/list";

// 재고 관리 화면. 매장·검색·상태 조건은 주소에 있고, 목록은 쪽 단위(데스크톱)나 무한 스크롤(모바일)로 보여 줍니다.
export default function InventoryPage({ searchParams }: PageProps<"/inventory">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeading icon="inventory" title="재고 관리" />
          <ListSkeleton />
        </>
      }
    >
      <InventoryContent searchParams={searchParams} />
    </Suspense>
  );
}

// 필요한 데이터를 받는 본문. 사용자·매장을 읽으므로 Suspense 안에서 그립니다.
async function InventoryContent({ searchParams }: Pick<PageProps<"/inventory">, "searchParams">) {
  const params = await searchParams;
  const [user, cafes] = await Promise.all([getCurrentUser(), listCafes()]);
  // 스태프는 cafe 파라미터와 관계없이 소속 매장만 봅니다.
  const cafe = resolveCafe(user, cafes, firstParam(params.cafe));

  // 매장이 정해지지 않았으면 안내만 보여 줍니다.
  if (!cafe) {
    return (
      <>
        <PageHeading icon="inventory" title="재고 관리" />
        <ListEmpty
          title="관리할 매장이 없습니다"
          description="소속 매장이 지정되지 않았습니다. 관리자에게 문의해주세요."
        />
      </>
    );
  }

  const filter = parseInventoryFilter(params);
  const listParams = { cafe: cafe.id, ...filter };
  const listKey = JSON.stringify(listParams);

  const { first, current, page, pageCount } = await loadPage(params, (range) => listInventory(cafe.id, filter, range));

  // 관리자만 매장을 바꿔 볼 수 있습니다.
  const cafeOptions =
    user.role === "admin" ? visibleCafes(user, cafes).map((c) => ({ value: c.id, label: c.name })) : undefined;

  return (
    <>
      <PageHeading
        icon="inventory"
        title={`재고 관리 · ${cafe.name}`}
        description={
          user.role === "admin"
            ? "매장을 골라 보유 게임과 수량·상태를 관리합니다."
            : "소속 매장의 보유 게임과 수량·상태를 관리합니다."
        }
        actions={<AddInventoryDialog cafeId={cafe.id} cafeName={cafe.name} />}
      />
      {/* key: 주소가 바뀌면 툴바 입력값(defaultValue)을 주소와 다시 맞춥니다. */}
      <ListToolbar key={listKey} action="/inventory" values={listParams} cafes={cafeOptions} showStatus />
      <p className="text-sm text-muted-foreground">보유 {first.total}종</p>

      {first.total === 0 ? (
        <ListEmpty />
      ) : (
        <>
          {/* 데스크톱(md 이상): 쪽 번호로 넘깁니다. */}
          <div className="hidden flex-col gap-4 md:flex">
            <InventoryTable entries={current.items} />
            <ListPagination page={page} pageCount={pageCount} path="/inventory" params={listParams} />
          </div>
          {/* 모바일: 무한 스크롤. 항상 첫 묶음부터 시작합니다. */}
          <div className="md:hidden">
            <InventoryInfiniteList
              key={listKey}
              cafeId={cafe.id}
              filter={filter}
              firstPage={first.items}
              total={first.total}
            />
          </div>
        </>
      )}
    </>
  );
}
