// 유형별 게임 목록 화면: 머리글, 정렬 링크, 게임 카드 격자
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CATEGORY_INFO, catalogGamesIn, type CategoryInfo } from "@avocado/domain/catalog";
import { buttonVariants } from "@avocado/ui/components/button";
import { Skeleton } from "@avocado/ui/components/skeleton";

import { PageHeader } from "@/widgets/site-header";
import { GAME_SORT_LABELS, GAME_SORTS, GameTile, GameTileSkeleton, parseGameSort, sortGames } from "@/entities/game";
import { pageMetadata } from "@/shared/lib/page-metadata";

// 주소의 유형 키로 유형 정보를 찾습니다. 없으면 undefined입니다.
const findCategory = (key: string) => CATEGORY_INFO.find((c) => c.key === key);

// 빌드할 때 유형마다 화면을 미리 만듭니다(일곱 가지).
export function generateStaticParams() {
  return CATEGORY_INFO.map((c) => ({ category: c.key }));
}

// 탭 제목·설명. 없는 유형이면 빈 객체입니다.
export async function generateMetadata({ params }: PageProps<"/games/[category]">): Promise<Metadata> {
  // 주소의 유형 키로 유형을 찾습니다.
  const category = findCategory((await params).category);
  return category
    ? pageMetadata({ title: category.label, description: category.description, path: `/games/${category.key}` })
    : {};
}

// 머리글의 뒤로 가기 링크(항상 홈)
const BACK_HOME = { href: "/", label: "홈으로" };

// 머리글과 본문을 따로 Suspense로 감싸 각각 준비되는 대로 보여 줍니다(Partial Prefetching과 함께).
export default function CategoryPage({ params, searchParams }: PageProps<"/games/[category]">) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-8">
      {/* 유형 이름을 기다리는 동안 자리 표시 */}
      <Suspense fallback={<PageHeader title={<Skeleton className="h-7 w-32 lg:h-10" />} back={BACK_HOME} />}>
        <CategoryHeader params={params} />
      </Suspense>
      <main id="main" tabIndex={-1} className="min-w-0 scroll-mt-14 lg:col-span-6 lg:scroll-mt-0">
        <div className="flex flex-col gap-8 rounded-lg border border-page bg-card px-5 py-10 text-card-foreground lg:min-h-screen lg:px-[60px] lg:py-[100px]">
          <Suspense fallback={<GridSkeleton />}>
            <CategoryContent params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

// 머리글: 없는 유형이면 404 화면으로 보냅니다.
async function CategoryHeader({ params }: Pick<PageProps<"/games/[category]">, "params">) {
  const category = findCategory((await params).category);
  // 없는 유형이면 404 화면을 보여 줍니다.
  if (!category) notFound();
  return <PageHeader title={category.bggType.toUpperCase()} back={BACK_HOME} />;
}

// 본문: params를 Suspense 안에서 읽어, 정적인 틀이 먼저 나가게 합니다.
async function CategoryContent({ params, searchParams }: PageProps<"/games/[category]">) {
  const category = findCategory((await params).category);
  if (!category) notFound();

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{category.label}</h1>
        <p className="tracking-tighter text-muted-foreground">{category.description}</p>
      </header>
      <Suspense fallback={<GridSkeleton />}>
        <SortedGames category={category} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// 정렬: 주소의 ?sort=를 읽어 정렬한 목록을 보여 줍니다. 다른 정렬 값을 누를 때마다 서버를 거치지 않고 정적 결과를 씁니다.
async function SortedGames({
  category,
  searchParams,
}: {
  category: CategoryInfo;
  searchParams: PageProps<"/games/[category]">["searchParams"];
}) {
  // 주소의 정렬 값을 검증해 쓰고 아니면 랭킹순입니다.
  const sort = parseGameSort((await searchParams).sort);
  const games = sortGames(catalogGamesIn(category.key), sort);
  return (
    <>
      {/* 정렬 링크. 지금 정렬은 채운 버튼으로 보이고 aria-current로 알립니다. 누를 때 기록이 쌓이지 않게 교체하고 스크롤을 지킵니다. */}
      <nav aria-label="정렬" className="flex flex-wrap items-center gap-2">
        {GAME_SORTS.map((s) => (
          // 기본 정렬(랭킹순)은 쿼리 없는 주소로 보냅니다.
          <Link
            key={s}
            href={s === "ranking" ? `/games/${category.key}` : `/games/${category.key}?sort=${s}`}
            replace
            scroll={false}
            aria-current={s === sort ? "true" : undefined}
            className={buttonVariants({ variant: s === sort ? "default" : "outline", size: "sm" })}
          >
            {GAME_SORT_LABELS[s]}
          </Link>
        ))}
        <span className="ml-auto font-stat text-sm text-muted-foreground tabular-nums">{games.length}종</span>
      </nav>
      {/* 카드 격자. morph를 주면 눌렀을 때 표지가 상세 화면의 표지로 이어집니다(<ViewTransition>). */}
      <ul className="-mx-5 grid grid-cols-2 bg-page md:grid-cols-3 lg:mx-0 xl:grid-cols-4 2xl:grid-cols-5">
        {games.map((game) => (
          <li key={game.bggId}>
            <GameTile
              game={game}
              morph
              sizes="(min-width: 1536px) 14vw, (min-width: 1280px) 17vw, (min-width: 1024px) 23vw, (min-width: 768px) 33vw, 50vw"
            />
          </li>
        ))}
      </ul>
    </>
  );
}

// 목록을 받는 동안의 카드 자리(10장)
function GridSkeleton() {
  return (
    // role="status"와 이름으로 화면 낭독기에 불러오는 중임을 알립니다.
    <div
      role="status"
      aria-label="게임 목록을 불러오는 중입니다"
      className="-mx-5 grid grid-cols-2 bg-page md:grid-cols-3 lg:mx-0 xl:grid-cols-4 2xl:grid-cols-5"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <GameTileSkeleton key={i} />
      ))}
    </div>
  );
}
