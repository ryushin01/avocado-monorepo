// 정적 데모의 모든 주소를 받는 라우트([[...slug]]는 "/"도 포함하는 선택적 모든 경로)입니다.
// 주소마다 HTML을 하나씩 만들고, 브라우저에서는 데모 라우터가 화면을 그립니다.
import type { Metadata } from "next";

import { metadata as reservationMetadata } from "@/_pages/reservation";
import { metadata as waitlistMetadata } from "@/_pages/waitlist";
import { STATIC_DEMO_PATHS } from "@/static-demo/paths";
import { StaticDemoApp } from "@/static-demo/static-demo-app";

// 목록에 없는 주소는 만들지 않습니다(정적 파일이라 요청 때 새로 만들 수 없음).
export const dynamicParams = false;

// 미리 만들 주소: "/"는 빈 배열, "/games"는 ["games"]
export function generateStaticParams() {
  return STATIC_DEMO_PATHS.map((path) => ({ slug: path === "/" ? [] : path.slice(1).split("/") }));
}

// 주소마다 페이지 제목을 평소 화면과 같게 둡니다.
export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const path = (await params).slug?.join("/");
  if (path === "reservation") return reservationMetadata;
  if (path === "waitlist") return waitlistMetadata;
  return {};
}

export default function StaticDemoPage() {
  return <StaticDemoApp />;
}
