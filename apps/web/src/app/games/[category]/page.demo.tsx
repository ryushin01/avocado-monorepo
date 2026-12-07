// 정적 데모의 /games/<유형> 라우트
import { CategoryPage } from "@/_pages/category";
import { StaticDemoCategory } from "@/static-demo/static-demo-category";

// 경로 목록과 제목은 평소 화면과 같게 둡니다.
export { generateStaticParams, generateMetadata } from "@/_pages/category";

// 서버에서는 유형 값을 params(Promise)로 받습니다.
export default async function StaticDemoCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return (
    <StaticDemoCategory
      // 정적 HTML에는 서버가 그린 목록 화면을 넣어 두고(fallback), 브라우저에서 데모 라우터가 이어받아 정렬 등 쿼리를 처리합니다.
      category={category}
      fallback={<CategoryPage params={Promise.resolve({ category })} searchParams={Promise.resolve({})} />}
    />
  );
}
