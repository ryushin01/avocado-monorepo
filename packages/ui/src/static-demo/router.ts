"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createElement, Suspense, use, useEffect, useSyncExternalStore, type ReactNode } from "react";

import { getDataVersion, subscribeDataVersion } from "./data-version";
import { resolveServerTree } from "./resolve-server-tree";

/**
 * 정적 데모(서버 없이 브라우저만으로 도는 공개 데모)의 화면 전환.
 * 주소가 바뀌거나 서버 액션이 데이터를 바꾸면(revalidatePath → data-version) 그 주소의 서버 컴포넌트 트리를 브라우저에서 다시 푼다.
 * 서버 코드가 던진 redirect()·forbidden()·notFound()는 이동하거나 fallbacks의 화면으로 바꾼다.
 */
export type StaticDemoRoute = (
  path: string,
  searchParams: Record<string, string>,
) => { element: ReactNode; title?: string };

type Fallbacks = { forbidden?: ReactNode; notFound?: ReactNode; loading?: ReactNode };
type Outcome = { tree: ReactNode; title?: string; redirectTo?: string };

let last: { key: string; promise: Promise<Outcome> } | undefined;

export function StaticDemoRouter({ route, fallbacks = {} }: { route: StaticDemoRoute; fallbacks?: Fallbacks }) {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const loading = fallbacks.loading ?? createElement(Loading);
  return createElement(
    Suspense,
    { fallback: loading },
    hydrated ? createElement(RouteView, { route, fallbacks }) : loading,
  );
}

function RouteView({ route, fallbacks }: { route: StaticDemoRoute; fallbacks: Fallbacks }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const router = useRouter();
  const version = useSyncExternalStore(subscribeDataVersion, getDataVersion, getDataVersion);
  const key = `${pathname}?${search}#${version}`;
  const { tree, title, redirectTo } = use(cachedRoute(key, () => resolveRoute(route, pathname, search, fallbacks)));

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
    // Next.js가 루트 레이아웃의 제목을 다시 넣은 뒤에 화면 제목을 쓴다.
    else if (title) document.title = title;
  }, [redirectTo, title, router]);
  return tree;
}

/** 같은 주소·데이터 버전이면 앞서 푼 결과(같은 Promise)를 다시 쓴다(use()가 같은 Promise를 받아야 한다). */
function cachedRoute(key: string, resolve: () => Promise<Outcome>): Promise<Outcome> {
  if (last?.key !== key) last = { key, promise: resolve() };
  return last.promise;
}

function resolveRoute(
  route: StaticDemoRoute,
  pathname: string,
  search: string,
  fallbacks: Fallbacks,
): Promise<Outcome> {
  const { element, title } = route(normalizePath(pathname), Object.fromEntries(new URLSearchParams(search)));
  // 렌더링 중에 컴포넌트를 부르면 지금 그리는 컴포넌트의 훅에 섞이므로, 렌더링이 끝난 뒤(마이크로태스크)에 푼다.
  return Promise.resolve(element)
    .then(resolveServerTree)
    .then(
      (tree) => ({ tree, title }),
      (error: unknown) => interrupt(error, fallbacks),
    );
}

/** redirect()·forbidden()·notFound()가 던지는 오류(digest)를 이동·안내 화면으로 바꾼다. */
export function interrupt(error: unknown, fallbacks: Fallbacks): Outcome {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : "";
  if (digest.startsWith("NEXT_REDIRECT;")) return { tree: null, redirectTo: digest.split(";").slice(2, -2).join(";") };
  if (digest === "NEXT_HTTP_ERROR_FALLBACK;403" && fallbacks.forbidden) return { tree: fallbacks.forbidden };
  if (digest === "NEXT_HTTP_ERROR_FALLBACK;404" && fallbacks.notFound) return { tree: fallbacks.notFound };
  throw error;
}

/** /a/ · /a.html · /index.html → /a · / */
export function normalizePath(pathname: string): string {
  const path = pathname
    .replace(/\.html$/, "")
    .replace(/\/index$/, "/")
    .replace(/\/+$/, "");
  return path || "/";
}

const subscribeNothing = () => () => {};

function Loading() {
  return createElement(
    "p",
    { role: "status", className: "p-4 text-sm text-muted-foreground" },
    "데모 데이터를 불러오는 중…",
  );
}
