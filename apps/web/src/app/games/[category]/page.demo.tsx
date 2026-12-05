// 정적 데모 빌드(NEXT_PUBLIC_STATIC_DEMO=1)의 유형별 게임. 기본 정렬은 미리 그려 두고, 주소의 정렬(?sort=)은 브라우저에서 다시 그린다.
import { CategoryPage } from "@/_pages/category";
import { StaticDemoCategory } from "@/static-demo/static-demo-category";

export { generateStaticParams, generateMetadata } from "@/_pages/category";

export default async function StaticDemoCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return (
    <StaticDemoCategory
      category={category}
      fallback={<CategoryPage params={Promise.resolve({ category })} searchParams={Promise.resolve({})} />}
    />
  );
}
