// 정적 데모의 화면 라우터입니다. 서버가 없으므로 주소가 바뀔 때마다 브라우저에서 라우트 함수를 불러
// 서버 컴포넌트 트리를 풀고(resolveServerTree), 그 결과를 그립니다.
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createElement, Suspense, use, useEffect, useSyncExternalStore, type ReactNode } from "react";

import { getDataVersion, subscribeDataVersion } from "./data-version";
import { resolveServerTree } from "./resolve-server-tree";

// 주소와 쿼리를 받아 그릴 요소를 돌려주는 함수(앱의 static-demo-app이 만듦)
export type StaticDemoRoute = (path: string, searchParams: Record<string, string>) => ReactNode;

// 권한 없음·없는 화면·불러오는 중일 때 대신 그릴 요소들
type Fallbacks = { forbidden?: ReactNode; notFound?: ReactNode; loading?: ReactNode };
// 풀어 낸 결과: 그릴 트리, 또는 옮겨 갈 주소
type Outcome = { tree: ReactNode; redirectTo?: string };

// 마지막으로 푼 주소와 그 Promise. use()는 같은 Promise를 다시 받아야 하므로 렌더링 밖에 기억해 둡니다.
let last: { key: string; promise: Promise<Outcome> } | undefined;

// 라우터의 입구. 하이드레이션 전에는 불러오는 중 화면을 그려, 정적 HTML과 첫 렌더링이 같게 합니다.
export function StaticDemoRouter({ route, fallbacks = {} }: { route: StaticDemoRoute; fallbacks?: Fallbacks }) {
  // 서버(정적 HTML을 만들 때)에서는 false, 브라우저에서는 true가 되는 값입니다. 구독할 것은 없습니다.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const loading = fallbacks.loading ?? createElement(Loading);
  // Suspense가 use()가 기다리는 동안 불러오는 중 화면을 보여 줍니다.
  return createElement(
    Suspense,
    { fallback: loading },
    hydrated ? createElement(RouteView, { route, fallbacks }) : loading,
  );
}

// 지금 주소를 그리는 부분
function RouteView({ route, fallbacks }: { route: StaticDemoRoute; fallbacks: Fallbacks }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const router = useRouter();
  // 데이터 버전이 오르면(서버 액션 뒤) 같은 주소라도 다시 풉니다.
  const version = useSyncExternalStore(subscribeDataVersion, getDataVersion, getDataVersion);
  // 주소·쿼리·데이터 버전을 합친 열쇠가 같으면 앞서 푼 결과를 다시 씁니다.
  const key = `${pathname}?${search}#${version}`;
  // use()는 Promise가 끝날 때까지 이 컴포넌트를 잠시 멈추고(Suspense), 끝나면 결과를 돌려줍니다.
  const { tree, redirectTo } = use(cachedRoute(key, () => resolveRoute(route, pathname, search, fallbacks)));

  // redirect()를 만났으면 그 주소로 바꿉니다(뒤로 가기 기록을 남기지 않음).
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);
  return tree;
}

// 열쇠가 바뀔 때만 새로 풉니다.
function cachedRoute(key: string, resolve: () => Promise<Outcome>): Promise<Outcome> {
  if (last?.key !== key) last = { key, promise: resolve() };
  return last.promise;
}

// 라우트 함수를 불러 트리를 풀고, 실패하면 Next.js의 특별한 오류(이동·403·404)를 화면으로 바꿉니다.
function resolveRoute(
  route: StaticDemoRoute,
  pathname: string,
  search: string,
  fallbacks: Fallbacks,
): Promise<Outcome> {
  // 주소를 정리하고 쿼리 문자열을 객체로 바꿔 넘깁니다.
  const element = route(normalizePath(pathname), Object.fromEntries(new URLSearchParams(search)));
  return Promise.resolve(element)
    .then(resolveServerTree)
    .then(
      (tree) => ({ tree }),
      (error: unknown) => interrupt(error, fallbacks),
    );
}

// redirect()·forbidden()·notFound()가 던지는 오류는 digest에 종류가 적혀 있습니다. 그 밖의 오류는 다시 던져 오류 화면으로 보냅니다.
export function interrupt(error: unknown, fallbacks: Fallbacks): Outcome {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : "";
  // "NEXT_REDIRECT;종류;주소;상태;" 모양에서 주소 부분을 꺼냅니다.
  if (digest.startsWith("NEXT_REDIRECT;")) return { tree: null, redirectTo: digest.split(";").slice(2, -2).join(";") };
  if (digest === "NEXT_HTTP_ERROR_FALLBACK;403" && fallbacks.forbidden) return { tree: fallbacks.forbidden };
  if (digest === "NEXT_HTTP_ERROR_FALLBACK;404" && fallbacks.notFound) return { tree: fallbacks.notFound };
  throw error;
}

// 정적 파일 주소(/x.html, /x/index)를 라우트 주소(/x)로 맞추고 끝의 /를 뗍니다.
export function normalizePath(pathname: string): string {
  const path = pathname
    .replace(/\.html$/, "")
    .replace(/\/index$/, "/")
    .replace(/\/+$/, "");
  return path || "/";
}

// 아무것도 구독하지 않는 구독 함수(하이드레이션 여부만 읽으려고 씀)
const subscribeNothing = () => () => {};

// 기본 불러오는 중 안내. role="status"라 화면 낭독기가 읽습니다.
function Loading() {
  return createElement(
    "p",
    { role: "status", className: "p-4 text-sm text-muted-foreground" },
    "데모 데이터를 불러오는 중…",
  );
}
