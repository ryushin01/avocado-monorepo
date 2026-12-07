// 키오스크 첫 화면(서버 컴포넌트): 환영 문구, 세 가지 메뉴, 로고 출처
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@avocado/ui/components/skeleton";
import { cn } from "@avocado/ui/lib/utils";

import { AutoRefresh } from "@/shared/ui/auto-refresh";
import { ConnectionError } from "@/shared/ui/connection-error";
import { IdleReturn } from "@/shared/ui/idle-return";
import { KIOSK_GUTTER, KioskDivider, KioskHeader, MonoLabel } from "@/shared/ui/kiosk-header";
import { fetchCafeGamesOrSnapshot } from "@/shared/api/index.server";
import { OfflineDataNotice } from "@/shared/ui/offline-data-notice";

// 로고 아이콘 출처(Flaticon). 사용 조건이라 지우지 않습니다.
const LOGO_CREDIT = "Avocado icons created by amonrat rungreangfangsai - Flaticon";
const LOGO_CREDIT_URL = "https://www.flaticon.com/authors/amonrat-rungreangfangsai";

// 메뉴 세 칸의 주소·제목·작은 꼬리표·설명
const MENU = [
  {
    href: "/games",
    title: "게임 둘러보기",
    tags: "인원 — 유형 — 이용 현황",
    description: "인원과 유형으로 지금 할 수 있는 게임을 찾아보세요.",
  },
  {
    href: "/reservation",
    title: "예약 확인",
    tags: "뒷자리 — 도착 알림",
    description: "전화번호 뒷자리로 오늘 예약을 확인하고 도착을 알립니다.",
  },
  {
    href: "/waitlist",
    title: "대기 등록",
    tags: "현장 대기 — 내 순서",
    description: "자리가 나면 순서대로 안내해드립니다. 내 순서도 확인할 수 있습니다.",
  },
] as const;

// 메뉴 칸이 차례로 떠오르게 지연 시간을 다르게 줍니다(CSS 변수 --rise-delay).
const MENU_DELAYS = ["[--rise-delay:500ms]", "[--rise-delay:620ms]", "[--rise-delay:740ms]"] as const;

export default function HomePage() {
  return (
    <>
      <KioskHeader current="home" />
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "flex w-full flex-1 flex-col gap-14 pt-6 pb-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          KIOSK_GUTTER,
        )}
      >
        {/* 손님이 없는 동안에도 보유·이용 가능 수가 최신이게 1분마다 다시 받습니다. */}
        <AutoRefresh seconds={60} />
        <IdleReturn />
        {/* 환영 문구만 데이터가 필요해 Suspense로 따로 스트리밍합니다. */}
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Welcome />
        </Suspense>

        <nav aria-label="메뉴" className="flex flex-col gap-8">
          <KioskDivider />
          <ul className="grid gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-6 md:grid-cols-3">
            {MENU.map((item, i) => (
              <li key={item.href} className={cn("kiosk-settle", MENU_DELAYS[i])}>
                <MenuItem index={i + 1} {...item} />
              </li>
            ))}
          </ul>
        </nav>

        {/* 브라우저에서는 링크로, 전체 화면(설치형 앱)에서는 다른 앱으로 나가지 않게 글자로만 보입니다. */}
        <p className="mt-auto text-center font-mono text-xs text-muted-foreground">
          로고 아이콘:{" "}
          <a
            href={LOGO_CREDIT_URL}
            lang="en"
            className="inline-flex min-h-6 items-center underline underline-offset-4 outline-none focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/60 [@media(display-mode:fullscreen)]:hidden [@media(display-mode:standalone)]:hidden"
          >
            {LOGO_CREDIT}
          </a>
          <span
            lang="en"
            className="hidden [@media(display-mode:fullscreen)]:inline [@media(display-mode:standalone)]:inline"
          >
            {LOGO_CREDIT}
          </span>
        </p>
      </main>
    </>
  );
}

// 매장 이름과 보유 게임 수를 보여 주는 환영 문구
async function Welcome() {
  // 연결이 안 되면 오프라인 목록으로 대신합니다.
  const result = await fetchCafeGamesOrSnapshot();
  if (!result.ok) return <ConnectionError reason={result.reason} />;
  const { cafe, games } = result.data;
  // 지금 바로 빌릴 수 있는 게임 수
  const available = games.filter((g) => g.availability === "available").length;
  return (
    <header className="flex flex-col gap-[clamp(2.5rem,7vh,5rem)]">
      <div className="kiosk-settle grid items-start gap-6 [--rise-delay:200ms] md:grid-cols-[1fr_1fr_1.25fr]">
        <MonoLabel>Board game cafe</MonoLabel>
        <MonoLabel>{cafe.name} · Self kiosk</MonoLabel>
        <div className="flex flex-col gap-4">
          <p className="indent-12 text-[0.9375rem] leading-relaxed text-muted-foreground">
            {cafe.name}에 오신 것을 환영합니다.{" "}
            <span className="text-foreground tabular-nums">
              {/* 오프라인 목록이면 이용 가능 수를 알 수 없어 빼고 씁니다. */}
              보유 게임 {games.length}종{!result.offline && ` · 지금 바로 이용 가능 ${available}종`}
            </span>
            . 게임을 찾고, 오늘 예약을 확인하고, 현장 대기를 이 화면에서 바로 할 수 있습니다.
          </p>
          {result.offline && <OfflineDataNotice />}
        </div>
      </div>
      {/* 영문 큰 글자는 장식이라 화면 낭독기에서 숨기고, 실제 제목은 아래 h1입니다. */}
      <div className="flex flex-col">
        <p
          aria-hidden
          lang="en"
          className="kiosk-rise font-serif text-[clamp(3.5rem,8vw,6.5rem)] leading-[1.02] font-light tracking-[-0.01em] uppercase"
        >
          <span className="[--rise-delay:250ms]">Avocado Kiosk</span>
        </p>
        <h1 className="kiosk-rise ml-[clamp(2rem,7vw,6rem)] text-[clamp(3rem,7vw,5.75rem)] leading-[1.08] font-medium tracking-[-0.03em]">
          <span className="[--rise-delay:420ms]">무엇을 도와드릴까요?</span>
        </h1>
      </div>
    </header>
  );
}

// 메뉴 칸 하나. 칸 전체가 링크입니다.
function MenuItem({
  index,
  href,
  title,
  tags,
  description,
}: {
  index: number;
  href: string;
  title: string;
  tags: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col gap-3 border-b border-input pt-1 pb-5 outline-none focus-visible:rounded-[5px] focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      {/* 순번·꼬리표는 장식이라 화면 낭독기에서 숨깁니다(링크 이름은 제목과 설명). */}
      <span aria-hidden className="flex items-baseline justify-between gap-3">
        <MonoLabel>Menu /0{index}</MonoLabel>
        <MonoLabel className="text-right">{tags}</MonoLabel>
      </span>
      <span className="flex items-center justify-between gap-4">
        <span className="text-[clamp(1.625rem,2.6vw,2rem)] leading-tight tracking-[-0.01em] transition-opacity duration-300 group-hover:opacity-60">
          {title}
        </span>
        <ArrowRight
          aria-hidden
          strokeWidth={1}
          className="size-7 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
        />
      </span>
      <span className="text-[0.9375rem] leading-relaxed text-muted-foreground">{description}</span>
    </Link>
  );
}
