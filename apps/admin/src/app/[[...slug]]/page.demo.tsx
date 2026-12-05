// 정적 데모 빌드(NEXT_PUBLIC_STATIC_DEMO=1)에서만 쓰는 라우트. 모든 화면을 브라우저에서 그린다(src/static-demo).
// 평소 빌드는 pageExtensions가 달라 이 파일을 라우트로 쓰지 않는다.
import type { Metadata } from "next";

import { metadata as loginMetadata } from "@/_pages/login";
import { metadata as passwordMetadata } from "@/_pages/password";
import { STATIC_DEMO_PATHS } from "@/static-demo/paths";
import { StaticDemoApp } from "@/static-demo/static-demo-app";

export const dynamicParams = false;

export function generateStaticParams() {
  return STATIC_DEMO_PATHS.map((path) => ({ slug: path === "/" ? [] : path.slice(1).split("/") }));
}

/** 평소 라우트와 같은 화면 제목 */
export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const path = (await params).slug?.join("/");
  if (path === "login") return loginMetadata;
  if (path === "password") return passwordMetadata;
  return {};
}

export default function StaticDemoPage() {
  return <StaticDemoApp />;
}
