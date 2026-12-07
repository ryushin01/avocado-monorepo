// 페이지별 제목·설명·공유 미리보기(Open Graph)를 한 모양으로 만드는 도우미입니다.
import type { Metadata } from "next";

import { BRAND, SHARE_IMAGE } from "@/shared/config";

// 제목·설명·경로를 받아 Next.js Metadata 객체를 돌려줍니다.
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    // canonical은 검색 엔진에 "이 주소가 대표 주소"라고 알리는 표시입니다.
    alternates: { canonical: path },
    // 카카오톡·SNS로 공유할 때 보이는 미리보기 정보
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: BRAND.name,
      title: `${title} | ${BRAND.name}`,
      description,
      url: path,
      images: [SHARE_IMAGE],
    },
  };
}
