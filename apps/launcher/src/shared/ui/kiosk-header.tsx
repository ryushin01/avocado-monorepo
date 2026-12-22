// 키오스크 화면 공통 머리글과 모양 도우미(글자 꾸밈, 버튼 클래스, 구분선)입니다.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@avocado/ui/lib/utils";

import { PullToRefresh } from "./pull-to-refresh";

// 지금 화면이 어디인지
export type KioskSection = "home" | "games" | "reservation" | "waitlist";

// 머리글 오른쪽에 둘 메뉴. 홈은 따로 그립니다.
const NAV: { section: Exclude<KioskSection, "home">; href: string; label: string }[] = [
  { section: "games", href: "/games", label: "게임 둘러보기" },
  { section: "reservation", href: "/reservation", label: "예약 확인" },
];

// 화면 양옆 여백. 화면 너비에 따라 24~92px로 변합니다.
export const KIOSK_GUTTER = "px-[clamp(1.5rem,6.25vw,5.75rem)]";

// 머리글 링크 모양. 최소 높이 44px로 손가락으로 누르기 쉽게 합니다.
const navLink =
  "relative inline-flex min-h-11 items-center px-2 whitespace-nowrap text-[0.9375rem] text-foreground outline-none transition-opacity duration-300 hover:opacity-60 focus-visible:rounded-[5px] focus-visible:ring-3 focus-visible:ring-ring/60";

const rightRow = "flex items-center justify-end gap-[clamp(0.5rem,2.75vw,4.5rem)]";

// 외곽선 동작 링크·칩 모양
export const outlineAction =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] whitespace-nowrap border border-input px-7 text-[0.9375rem] text-foreground outline-none transition-colors duration-300 hover:bg-primary hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

// 외곽선 버튼: 마우스를 올리면 채워집니다.
export const kioskOutlineButton =
  "rounded-[5px] border-input bg-transparent font-normal transition-colors duration-300 hover:bg-primary hover:text-primary-foreground dark:border-input dark:bg-transparent dark:hover:bg-primary";

// 채운 버튼
export const kioskSolidButton = "rounded-[5px] font-normal transition-colors duration-300";

// 머리글. 홈에서는 메뉴 없이 장식 글자만, 다른 화면에서는 이동 링크를 보여 줍니다.
// 데이터를 보여 주는 화면(처음 화면·게임 둘러보기)에만 당겨서 새로 고침과 "새로 고침" 버튼을 둡니다.
// 예약 확인·대기 등록은 입력하는 화면이라 두지 않습니다(당김으로 입력 흐름이 흔들리지 않게).
// 화면마다 따로 넣지 않고 머리글이 고르는 까닭: 모든 화면이 같은 클라이언트 묶음을 써야 번들이 화면별로 갈라져 커지지 않습니다.
const REFRESHABLE: KioskSection[] = ["home", "games"];

export function KioskHeader({ current }: { current: KioskSection }) {
  // 버튼(44px) 안의 아이콘이 화면 여백 끝에 맞고 앞 항목에 바로 붙게(아이콘 둘레 12px가 간격) 바깥 여백을 줄입니다.
  // 줄 간격(rightRow의 gap)을 그대로 두면 오른쪽 칸이 넓어져 가운데 로고가 밀립니다.
  const action = REFRESHABLE.includes(current) ? (
    <span style={{ display: "flex", marginInline: "calc(-1 * clamp(0.5rem, 2.75vw, 4.5rem)) -12px" }}>
      <PullToRefresh />
    </span>
  ) : null;
  const isHome = current === "home";
  // 로고 줄: 가는 선과 서체 글자
  const brand = (
    <>
      <span aria-hidden className="h-px w-8 bg-foreground/70" />
      <span className="font-serif text-lg tracking-[0.04em] uppercase" lang="en">
        Avocado
      </span>
    </>
  );
  return (
    <header className={cn("kiosk-settle grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-7", KIOSK_GUTTER)}>
      {/* 홈이 아니면 로고를 눌러 처음 화면으로 돌아갑니다. */}
      {isHome ? (
        <p className="flex min-h-11 items-center gap-3">{brand}</p>
      ) : (
        <Link href="/" className={cn(navLink, "gap-3 justify-self-start px-0")}>
          {brand}
        </Link>
      )}
      {/* 가운데 로고 그림은 장식이라 alt를 비웁니다. */}
      <Image src="/icon-192.png" alt="" width={36} height={36} unoptimized className="size-9" />
      {isHome ? (
        <div className={rightRow}>
          <span className="text-[0.9375rem]">보드게임 카페</span>
          <span className="text-[0.9375rem]">
            셀프 키오스크
            <sup aria-hidden className="ml-0.5 font-mono text-[0.5625rem] text-muted-foreground">
              03
            </sup>
          </span>
          {action}
        </div>
      ) : (
        // 이름 있는 이동 영역. 지금 화면은 aria-current="page"로 알립니다.
        <nav aria-label="화면 이동" className={rightRow}>
          <Link href="/" className={navLink}>
            처음으로
          </Link>
          {NAV.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current === item.section ? "page" : undefined}
              className={cn(navLink, "aria-[current=page]:underline aria-[current=page]:underline-offset-8")}
            >
              {item.label}
              <sup aria-hidden className="absolute top-1.5 -right-2 font-mono text-[0.5625rem] text-muted-foreground">
                0{i + 1}
              </sup>
            </Link>
          ))}
          <Link href="/waitlist" aria-current={current === "waitlist" ? "page" : undefined} className={outlineAction}>
            대기 등록
          </Link>
          {action}
        </nav>
      )}
    </header>
  );
}

// 고정폭 작은 꼬리표 글자
export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("font-mono text-xs leading-snug tracking-[0.02em] text-muted-foreground uppercase", className)}>
      {children}
    </span>
  );
}

// 화면 제목: 영문 서체(serif)와 한글(sans)을 섞고 떠오르는 효과를 줍니다.
export function KioskTitle({ label, serif, sans }: { label: string; serif: string; sans: string }) {
  return (
    <div className="flex flex-col gap-5">
      <MonoLabel>
        {label} <span aria-hidden>►</span>
      </MonoLabel>
      <h1 className="kiosk-rise text-[clamp(2.75rem,6vw,4.25rem)] leading-[1.05] tracking-[-0.02em]">
        <span>
          <span className="font-serif font-light uppercase">{serif}</span> <span className="font-medium">{sans}</span>
        </span>
      </h1>
    </div>
  );
}

// 가는 구분선. 양 끝의 작은 삼각형은 장식입니다.
export function KioskDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative h-px bg-input",
        "before:absolute before:top-[-3px] before:left-0 before:border-y-[3.5px] before:border-l-[6px] before:border-y-transparent before:border-l-input",
        "after:absolute after:top-[-3px] after:right-0 after:border-y-[3.5px] after:border-r-[6px] after:border-y-transparent after:border-r-input",
        className,
      )}
    />
  );
}
