import { cloneElement, Fragment, createElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * 정적 데모(브라우저만으로 도는 공개 데모)에서 서버 컴포넌트 트리를 브라우저에서 미리 풀어 둔다.
 * - async 컴포넌트는 기다린 결과로 바꾼다(브라우저 React는 async 컴포넌트를 그리지 못한다).
 * - 훅이 없는 동기 컴포넌트는 불러서 안의 async 컴포넌트까지 푼다.
 * - 훅을 쓰는 컴포넌트(클라이언트 컴포넌트)는 렌더링 밖에서 부르면 바로 던지므로 그대로 두고, props 안의 요소만 푼다.
 * 서버 코드는 바꾸지 않고, 정적 데모 빌드가 DB·로그인을 브라우저용 모듈로 바꿔 끼운다(next.config.ts).
 */
export async function resolveServerTree(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map((child: ReactNode) => resolveServerTree(child)));
  if (isPromiseLike(node)) return resolveServerTree(await node);
  if (!isValidElement<Record<string, unknown>>(node)) return node;

  const { type, props, key } = node;
  if (typeof type === "function" && !isClassComponent(type)) {
    const render = type as (props: Record<string, unknown>) => ReactNode | Promise<ReactNode>;
    let output: ReactNode | Promise<ReactNode>;
    if (isAsyncFunction(render)) {
      output = await render(props);
    } else {
      try {
        output = render(props);
      } catch (error) {
        if (!isHookCallError(error)) throw error;
        return resolveProps(node);
      }
    }
    const resolved = await resolveServerTree(await output);
    return key === null ? resolved : createElement(Fragment, { key }, resolved);
  }
  return resolveProps(node);
}

async function resolveProps(node: ReactElement<Record<string, unknown>>): Promise<ReactNode> {
  const entries = await Promise.all(
    Object.entries(node.props).map(
      async ([name, value]) =>
        [name, hasElements(value) ? await resolveServerTree(value as ReactNode) : value] as const,
    ),
  );
  return cloneElement(node, Object.fromEntries(entries));
}

function hasElements(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasElements);
  return isValidElement(value);
}

function isPromiseLike(value: unknown): value is PromiseLike<ReactNode> {
  return typeof value === "object" && value !== null && "then" in value && typeof value.then === "function";
}

function isAsyncFunction(fn: unknown): boolean {
  return typeof fn === "function" && fn.constructor.name === "AsyncFunction";
}

function isClassComponent(fn: unknown): boolean {
  return (
    typeof fn === "function" && typeof fn.prototype === "object" && fn.prototype !== null && "render" in fn.prototype
  );
}

/**
 * 렌더링 밖에서 훅·use(Context)를 부르면 React가 Invalid hook call(운영 빌드는 #321), Context can only be read(#308)
 * 이나 TypeError를 던진다(클라이언트 컴포넌트라는 뜻).
 */
export function isHookCallError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  return error instanceof Error && /Invalid hook call|Context can only be read|error #(321|308)\b/.test(error.message);
}
