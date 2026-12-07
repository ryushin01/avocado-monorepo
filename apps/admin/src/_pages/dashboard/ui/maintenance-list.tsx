import { Wrench } from "lucide-react";
import Link from "next/link";

import { GameThumbnail } from "@/entities/game";
import { formatUpdatedAt } from "@/shared/lib/format";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@avocado/ui/components/empty";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@avocado/ui/components/item";
import type { InventorySummary } from "@/entities/inventory";
import { buildListHref } from "@/shared/lib/list";

// 최근 점검 중으로 바뀐 게임 목록. 누르면 그 매장의 재고 목록에서 그 게임을 찾아 줍니다.
export function MaintenanceList({
  entries,
  showCafe,
}: {
  entries: InventorySummary["maintenance"];
  showCafe: boolean;
}) {
  if (entries.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wrench />
          </EmptyMedia>
          <EmptyTitle>점검 중인 게임이 없습니다</EmptyTitle>
          <EmptyDescription>모든 게임을 이용할 수 있습니다.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ItemGroup className="gap-1" aria-label="점검 중인 게임">
      {/* 항목이 링크라 역할을 바꾸지 않고 목록 항목으로 감쌉니다(ItemGroup은 role=list). */}
      {entries.map((entry) => (
        <div key={`${entry.cafeId}:${entry.gameId}`} role="listitem">
          <Item
            size="sm"
            render={
              <Link
                href={buildListHref("/inventory", {
                  cafe: entry.cafeId,
                  q: entry.game.name,
                })}
              />
            }
          >
            <ItemMedia>
              <GameThumbnail game={entry.game} className="size-8" />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <ItemTitle className="truncate">{entry.game.name}</ItemTitle>
              <ItemDescription>
                {showCafe && `${entry.cafe.name} · `}
                {formatUpdatedAt(entry.updatedAt)} 변경
              </ItemDescription>
            </ItemContent>
          </Item>
        </div>
      ))}
    </ItemGroup>
  );
}
