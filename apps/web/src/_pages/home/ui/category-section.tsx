// 홈의 유형 한 구역: 제목, 순위 상위 게임 가로 목록, 전체 목록 링크, 사이 사진
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { type CategoryInfo, catalogGamesIn } from "@avocado/domain/catalog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@avocado/ui/components/carousel";

import { CATEGORY_BANNERS } from "@/shared/config";

import { GameTile } from "@/entities/game";

// 가로 목록에 보일 게임 수
const PREVIEW_COUNT = 10;
// 이전·다음 화살표 모양. 끝에 닿으면 흐리게 보이되(aria-disabled) 초점은 남습니다.
const ARROW =
  "size-10 bg-card/90 aria-disabled:pointer-events-none aria-disabled:opacity-0 aria-disabled:focus-visible:pointer-events-auto aria-disabled:focus-visible:opacity-50";

// 한 유형의 구역. 이 유형 상위 게임과 사이 사진(banner)을 보여 줍니다.
export function CategorySection({ category }: { category: CategoryInfo }) {
  const games = catalogGamesIn(category.key).slice(0, PREVIEW_COUNT);
  const banner = CATEGORY_BANNERS[category.key];
  // 건너뛰기 링크가 가리킬 "전체 목록" 링크의 id
  const listLinkId = `category-${category.key}-list`;
  // 구역 이름을 제목과 aria-labelledby로 잇습니다.
  return (
    <section aria-labelledby={`category-${category.key}`}>
      <div className="flex flex-col gap-12 rounded-lg border border-page bg-card px-5 py-12 text-card-foreground lg:px-12 lg:py-24">
        <div className="flex flex-col gap-4">
          <h2 id={`category-${category.key}`} className="flex flex-col gap-1 text-4xl">
            <span lang="en" className="text-sm tracking-[4px] text-muted-foreground">
              {category.bggType.toUpperCase()}
            </span>
            {category.label}
          </h2>
          <p className="tracking-tighter text-muted-foreground">{category.description}</p>
        </div>
        {/* 카드가 열 장이라 키보드 사용자가 한 번에 건너뛸 수 있게 링크를 둡니다(초점이 있을 때만 보임). */}
        <div className="relative">
          <a
            href={`#${listLinkId}`}
            className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-md focus:outline-none focus:ring-3 focus:ring-ring"
          >
            {category.label} 카드 건너뛰기
          </a>
          {/* 가로로 넘기는 카드 목록. 같은 게임이 홈에 여러 번 나오지 않으므로 화면 전환 이름은 쓰지 않습니다. */}
          <Carousel
            opts={{ align: "start" }}
            aria-label={`${category.label} 순위 상위 게임`}
            className="-mx-5 bg-page lg:mx-0"
          >
            <CarouselContent className="ml-0">
              {games.map((game) => (
                <CarouselItem key={game.bggId} className="basis-5/6 pl-0 md:basis-1/3 xl:basis-1/4 2xl:basis-1/5">
                  <GameTile
                    game={game}
                    sizes="(min-width: 1536px) 14vw, (min-width: 1280px) 17vw, (min-width: 768px) 33vw, 84vw"
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className={`left-2 ${ARROW}`} />
            <CarouselNext className={`right-2 ${ARROW}`} />
          </Carousel>
        </div>
        {/* 이 유형의 전체 목록으로 가는 링크 */}
        <Link
          id={listLinkId}
          href={`/games/${category.key}`}
          className="flex items-center gap-3 tracking-tighter underline-offset-4 hover:underline"
        >
          {category.label}
          <span aria-hidden className="h-px flex-1 bg-page" />
          전체 목록 보기
          <ArrowRight className="size-4" />
        </Link>
      </div>
      {/* 사진이 있으면 구역 아래에 펼쳐 보입니다. 장식이 아니라 매장 분위기를 전하므로 alt를 둡니다. */}
      {banner && (
        <div className="space-reveal relative h-[50vw] overflow-hidden rounded-lg border border-page lg:h-[28vw]">
          <Image
            src={banner.src}
            unoptimized
            alt={banner.alt}
            fill
            className="space-reveal-image object-cover"
            style={{ objectPosition: banner.position }}
          />
        </div>
      )}
    </section>
  );
}
