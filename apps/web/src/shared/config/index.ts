// 설정 슬라이스의 공개 API: 방문 통계, Sentry, 브랜드·매장·사진 데이터, 사이트 주소, 정적 데모 여부
export {
  ANALYTICS_PATH,
  analyticsEnabled,
  analyticsUpstream,
  posthogKey,
  posthogOptions,
  stripUrlQueries,
  toVitalEvent,
  type VitalMetric,
} from "./analytics";
export { sentryOptions } from "./sentry";
export { BRAND, CATEGORY_BANNERS, FRANCHISE_CONTACT, HERO_IMAGES, SHARE_IMAGE, SITE_LINKS, STORES } from "./site";
export { siteUrl } from "./site-url";
export { isStaticDemo } from "./static-demo";
