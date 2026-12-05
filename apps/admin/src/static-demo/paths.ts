/** 정적 데모로 미리 만드는 주소. 그 밖의 주소는 404.html(없는 화면 안내)이 받는다. */
export const STATIC_DEMO_PATHS = [
  "/",
  "/audit",
  "/cafes",
  "/games",
  "/inventory",
  "/plays",
  "/reservations",
  "/staff",
  "/stats",
  "/login",
  "/password",
] as const;

export type StaticDemoPath = (typeof STATIC_DEMO_PATHS)[number];
