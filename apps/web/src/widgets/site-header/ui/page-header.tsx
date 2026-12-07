// 홈이 아닌 화면의 머리글: 화면 이름(영문), 뒤로 가기, 메뉴 버튼
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { BRAND } from "@/shared/config";

import { SiteMenu } from "./site-menu";

// back을 주면 왼쪽에 뒤로 가는 링크가 생깁니다.
export function PageHeader({ title, back }: { title: ReactNode; back?: { href: string; label: string } }) {
  return (
    // 위에 달라붙는 머리글. 모바일은 한 줄, 데스크톱은 왼쪽 세로 패널이 됩니다.
    <header className="sticky top-0 z-20 w-full rounded-b-lg border border-page bg-card text-card-foreground lg:col-span-2 lg:h-screen lg:rounded-lg">
      <div className="flex flex-wrap items-center lg:content-start lg:gap-y-10 lg:px-8 lg:py-[60px] xl:px-[60px]">
        {/* 데스크톱에서만 보이는 로고 링크 */}
        <Link href="/" className="hidden basis-full text-3xl tracking-[8px] lg:block">
          <span lang="en">{BRAND.wordmark}</span>
          <span className="sr-only"> 홈</span>
        </Link>
        {/* 화면 이름은 영문 표기라 lang="en"으로 알립니다. */}
        <div
          lang="en"
          className={`order-2 min-w-0 flex-1 truncate text-xl ${back ? "" : "pl-5 lg:pl-0"} tracking-tighter lg:order-none lg:basis-full lg:border-b lg:pb-4 lg:text-4xl`}
        >
          {title}
        </div>
        <div className="contents lg:flex lg:basis-full lg:items-center lg:justify-between lg:gap-2">
          {/* 뒤로 가기 링크: 모바일은 아이콘만, 데스크톱은 글자도 보입니다. */}
          {back && (
            <Link
              href={back.href}
              className="order-1 flex size-12 min-w-0 items-center justify-center gap-2 underline-offset-4 hover:underline lg:size-auto"
            >
              <ArrowLeft className="size-6 shrink-0" />
              <span className="sr-only lg:not-sr-only">{back.label}</span>
            </Link>
          )}
          <div className="order-3 shrink-0 lg:ml-auto">
            <SiteMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
