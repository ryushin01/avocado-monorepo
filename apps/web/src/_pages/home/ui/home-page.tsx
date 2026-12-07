import Link from "next/link";

import { CATEGORY_INFO } from "@avocado/domain/catalog";
import { buttonVariants } from "@avocado/ui/components/button";

import { CategorySection } from "./category-section";
import { HeroCarousel } from "./hero-carousel";
import { MainHeader, SiteMenu } from "@/widgets/site-header";
import { BRAND } from "@/shared/config";

// 홈: 왼쪽에 고정된 대문 영역과 오른쪽 유형별 게임 목록을 나란히 보여 줍니다(작은 화면은 위아래로 쌓음).
export default function HomePage() {
  return (
    <>
      <MainHeader menu={<SiteMenu />} />
      <main id="main" tabIndex={-1} className="grid grid-cols-1 lg:grid-cols-6">
        <section
          id="hero"
          aria-labelledby="hero-title"
          className="relative h-[90svh] overflow-hidden rounded-lg border border-page lg:sticky lg:top-0 lg:col-span-2 lg:h-screen"
        >
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end gap-3 bg-gradient-to-b from-black/60 via-black/10 via-30% to-black/85 px-5 pb-20 text-white lg:px-[60px] lg:pb-28">
            <h1 id="hero-title" className="text-3xl font-bold tracking-tighter text-balance xl:text-4xl">
              {BRAND.tagline}
            </h1>
            <p className="text-sm tracking-tighter text-white/90 xl:text-base">{BRAND.description}</p>
            <Link
              href="/about#stores"
              className={buttonVariants({ size: "lg", className: "pointer-events-auto mt-2 h-11 w-fit px-5" })}
            >
              가까운 매장 찾기
            </Link>
          </div>
          <HeroCarousel />
        </section>

        {/* 대문은 큰 화면에서 고정되고 이 영역만 스크롤됩니다. */}
        <div className="min-w-0 lg:col-span-4 lg:pt-20">
          {CATEGORY_INFO.map((category) => (
            <CategorySection key={category.key} category={category} />
          ))}
        </div>
      </main>
    </>
  );
}
