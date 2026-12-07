// 게임 둘러보기의 거르기 칩. 칩마다 조건이 담긴 링크라 스크립트 없이도(하이드레이션 전에도) 동작합니다.
import Link from "next/link";
import type { ReactNode } from "react";

import { GAME_CATEGORIES, GAME_CATEGORY_LABELS } from "@avocado/domain/catalog";
import { cn } from "@avocado/ui/lib/utils";

import { MonoLabel, outlineAction } from "@/shared/ui/kiosk-header";
import { type KioskFilter, kioskFilterHref, PLAYER_OPTIONS } from "../model/filter-games";

// 칩 하나. 지금 고른 칩은 aria-current로 알리고 채운 모양으로 보입니다.
function Chip({ href, active, children }: { href: string; active: boolean; children: string }) {
  return (
    <Link
      href={href}
      // 칩을 누를 때마다 뒤로 가기 기록이 쌓이지 않게 지금 기록을 바꾸고, 스크롤 위치를 지킵니다.
      replace
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        outlineAction,
        "h-12 px-5 text-base aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground",
      )}
    >
      {children}
    </Link>
  );
}

// 칩 한 줄. 이름표가 있으면 이름 있는 묶음(role="group")으로 읽힙니다.
function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      className="grid items-center gap-3 md:grid-cols-[8rem_1fr]"
    >
      {label ? (
        <MonoLabel>
          {label} <span aria-hidden>►</span>
        </MonoLabel>
      ) : (
        // 이름표가 없는 줄도 같은 격자 칸을 맞추려고 빈 칸을 둡니다.
        <span />
      )}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

// 인원·유형·이용 가능 세 줄의 칩
export function FilterChips({ filter }: { filter: KioskFilter }) {
  return (
    <div className="flex flex-col gap-3">
      <Row label="인원">
        {/* "전체"는 그 조건만 지운 링크입니다(다른 조건은 유지). */}
        <Chip href={kioskFilterHref({ ...filter, players: undefined })} active={!filter.players}>
          전체
        </Chip>
        {PLAYER_OPTIONS.map((n) => (
          <Chip key={n} href={kioskFilterHref({ ...filter, players: n })} active={filter.players === n}>
            {n === 8 ? "8명 이상" : `${n}명`}
          </Chip>
        ))}
      </Row>
      <Row label="유형">
        <Chip href={kioskFilterHref({ ...filter, category: undefined })} active={!filter.category}>
          전체
        </Chip>
        {GAME_CATEGORIES.map((c) => (
          <Chip key={c} href={kioskFilterHref({ ...filter, category: c })} active={filter.category === c}>
            {GAME_CATEGORY_LABELS[c]}
          </Chip>
        ))}
      </Row>
      <Row>
        {/* 누를 때마다 켜고 끕니다. */}
        <Chip
          href={kioskFilterHref({ ...filter, availableOnly: !filter.availableOnly })}
          active={Boolean(filter.availableOnly)}
        >
          지금 이용 가능한 게임만
        </Chip>
      </Row>
    </div>
  );
}
