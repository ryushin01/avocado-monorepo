// 정적 데모에서 서버 컴포넌트 트리를 브라우저에서 미리 풀어 주는 도우미입니다.
// async 컴포넌트(서버 컴포넌트)는 브라우저 React가 직접 그리지 못하므로, 함수를 직접 불러 결과 요소로 바꿔 둡니다.
import { cloneElement, Fragment, createElement, isValidElement, type ReactElement, type ReactNode } from "react";

// 노드 하나를 풀어 "그릴 수 있는 요소"로 만듭니다. 배열·Promise·요소를 차례로 다룹니다.
export async function resolveServerTree(node: ReactNode): Promise<ReactNode> {
  // 배열이면 원소마다 함께 풉니다.
  if (Array.isArray(node)) return Promise.all(node.map((child: ReactNode) => resolveServerTree(child)));
  // Promise면 기다린 뒤 결과를 다시 풉니다.
  if (isPromiseLike(node)) return resolveServerTree(await node);
  // 요소가 아니면(문자열·숫자·null) 그대로 둡니다.
  if (!isValidElement<Record<string, unknown>>(node)) return node;

  const { type, props, key } = node;
  // 함수 컴포넌트면 직접 불러 결과를 얻습니다(클래스 컴포넌트는 React에 맡김).
  if (typeof type === "function" && !isClassComponent(type)) {
    const render = type as (props: Record<string, unknown>) => ReactNode | Promise<ReactNode>;
    let output: ReactNode | Promise<ReactNode>;
    // async 함수는 서버 컴포넌트이므로 기다려 결과를 받습니다.
    if (isAsyncFunction(render)) {
      output = await render(props);
    } else {
      // 보통 함수는 불러 보되, 훅을 쓰는 클라이언트 컴포넌트라 렌더링 밖에서 부를 수 없으면 그대로 두고 자식만 풉니다.
      try {
        output = render(props);
      } catch (error) {
        if (!isHookCallError(error)) throw error;
        return resolveProps(node);
      }
    }
    // 결과 안에도 서버 컴포넌트가 있을 수 있어 다시 풉니다. key가 있었으면 Fragment로 감싸 key를 지킵니다.
    const resolved = await resolveServerTree(await output);
    return key === null ? resolved : createElement(Fragment, { key }, resolved);
  }
  return resolveProps(node);
}

// 요소 자체는 두고, props 안에 든 요소(children, 슬롯 등)만 풀어 새 요소를 만듭니다.
async function resolveProps(node: ReactElement<Record<string, unknown>>): Promise<ReactNode> {
  const entries = await Promise.all(
    Object.entries(node.props).map(
      async ([name, value]) =>
        [name, hasElements(value) ? await resolveServerTree(value as ReactNode) : value] as const,
    ),
  );
  const { children, ...rest } = Object.fromEntries(entries);
  // 자식이 여럿이면 배열 prop이 아니라 가변 인자로 넘깁니다. 배열 prop으로 넘기면 React가 원래 JSX의 정적 자식을
  // 동적 목록으로 보고 "key가 필요하다"는 경고를 냅니다(원래 key가 있던 목록의 key는 요소에 그대로 남습니다).
  if (Array.isArray(children)) return cloneElement(node, rest, ...(children as ReactNode[]));
  return cloneElement(node, children === undefined ? rest : { ...rest, children });
}

// 값 안에 React 요소가 있는지 봅니다(배열이면 원소 중 하나라도).
function hasElements(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasElements);
  return isValidElement(value);
}

// then 함수가 있는 값을 Promise처럼 봅니다.
function isPromiseLike(value: unknown): value is PromiseLike<ReactNode> {
  return typeof value === "object" && value !== null && "then" in value && typeof value.then === "function";
}

// async 함수인지 생성자 이름으로 구분합니다.
function isAsyncFunction(fn: unknown): boolean {
  return typeof fn === "function" && fn.constructor.name === "AsyncFunction";
}

// render 메서드가 있으면 클래스 컴포넌트입니다.
function isClassComponent(fn: unknown): boolean {
  return (
    typeof fn === "function" && typeof fn.prototype === "object" && fn.prototype !== null && "render" in fn.prototype
  );
}

// "렌더링 밖에서 훅을 불렀다"는 오류인지 봅니다. 운영 빌드는 메시지 대신 번호(#321, #308)만 줍니다.
export function isHookCallError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  return error instanceof Error && /Invalid hook call|Context can only be read|error #(321|308)\b/.test(error.message);
}
