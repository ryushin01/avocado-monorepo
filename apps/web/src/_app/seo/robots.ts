// 검색 로봇 규칙(/robots.txt)을 만듭니다.
import type { MetadataRoute } from "next";

import { siteUrl } from "@/shared/config";

// 모든 로봇에게 사이트 전체를 허용하되, 오류 모니터링 중계 경로(/monitoring)만 막고 사이트맵 주소를 알려 줍니다.
export function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/monitoring" },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
