import { createHash as nodeCreateHash, createHmac as nodeCreateHmac } from "node:crypto";

import { render, screen } from "@testing-library/react";
import { notFound, redirect } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "@avocado/ui/static-demo/node-crypto";
import { isHookCallError, resolveServerTree } from "@avocado/ui/static-demo/resolve-server-tree";
import { interrupt, normalizePath } from "@avocado/ui/static-demo/router";

// 정적 데모(src/static-demo)가 쓰는 공통 부품(@avocado/ui/static-demo)을 백오피스 화면 모양으로 확인한다.

async function Greeting({ name }: { name: Promise<string> }) {
  return <span>안녕하세요, {await name}님</span>;
}

function Shell({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <main>
      {aside}
      {children}
    </main>
  );
}

function Counter({ label }: { label: ReactNode }) {
  const [count] = useState(3);
  return (
    <p>
      {label} · {count}
    </p>
  );
}

describe("resolveServerTree", () => {
  it("async 컴포넌트와 그 안의 Suspense·props 요소까지 풀고, 훅을 쓰는 컴포넌트는 그대로 둔다", async () => {
    const tree = await resolveServerTree(
      <Shell aside={<Greeting name={Promise.resolve("김관리")} />}>
        <Suspense fallback={<p>불러오는 중</p>}>
          {[<Greeting key="a" name={Promise.resolve("이스태프")} />]}
          <Counter label={<Greeting name={Promise.resolve("박대표")} />} />
        </Suspense>
      </Shell>,
    );
    render(<>{tree}</>);
    expect(screen.getByText("안녕하세요, 김관리님")).toBeInTheDocument();
    expect(screen.getByText("안녕하세요, 이스태프님")).toBeInTheDocument();
    expect(screen.getByText("안녕하세요, 박대표님").parentElement).toHaveTextContent("안녕하세요, 박대표님 · 3");
  });

  it("자식이 여럿인 요소를 풀어도 React가 key 경고를 내지 않는다", async () => {
    // React는 key 없는 배열 자식을 그릴 때 console.error로 경고합니다. 풀어낸 트리는 원래 JSX처럼 정적 자식이어야 합니다.
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    // (React는 같은 경고를 요소 종류마다 한 번만 내므로, 다른 테스트가 쓰지 않는 article로 확인합니다.)
    const tree = await resolveServerTree(
      <article>
        <Greeting name={Promise.resolve("이스태프")} />
        <Counter label="방문" />
      </article>,
    );
    render(<>{tree}</>);
    expect(screen.getByText("안녕하세요, 이스태프님")).toBeInTheDocument();
    // 경고는 그릴 때(render) 나오므로 그린 뒤에 확인합니다.
    expect(errors).not.toHaveBeenCalled();
    // 다른 테스트가 진짜 console.error를 쓰도록 되돌립니다.
    errors.mockRestore();
  });

  it("서버 코드가 던진 오류는 그대로 올린다", async () => {
    async function Broken(): Promise<ReactNode> {
      throw new Error("DB 오류");
    }
    await expect(resolveServerTree(<Broken />)).rejects.toThrow("DB 오류");
  });

  it("훅을 부를 수 없다는 React 오류만 클라이언트 컴포넌트로 본다", () => {
    expect(isHookCallError(new TypeError("Cannot read properties of null"))).toBe(true);
    expect(isHookCallError(new Error("Minified React error #321; visit"))).toBe(true);
    expect(isHookCallError(new Error("Minified React error #308; visit"))).toBe(true);
    expect(isHookCallError(new Error("DB 오류"))).toBe(false);
  });
});

describe("정적 데모 라우터", () => {
  it("redirect·notFound를 이동과 안내 화면으로 바꾼다", () => {
    const caught = (fn: () => never) => {
      try {
        fn();
      } catch (error) {
        return error;
      }
    };
    expect(
      interrupt(
        caught(() => redirect("/login?error=inactive")),
        {},
      ),
    ).toEqual({
      tree: null,
      redirectTo: "/login?error=inactive",
    });
    const missing = <p>없음</p>;
    expect(interrupt(caught(notFound), { notFound: missing })).toEqual({ tree: missing });
    expect(() => interrupt(new Error("다른 오류"), {})).toThrow("다른 오류");
  });

  it("정적 파일 주소를 화면 주소로 맞춘다", () => {
    expect(normalizePath("/")).toBe("/");
    expect(normalizePath("/index.html")).toBe("/");
    expect(normalizePath("/reservations/")).toBe("/reservations");
    expect(normalizePath("/reservations.html")).toBe("/reservations");
  });
});

describe("브라우저용 node:crypto", () => {
  it("SHA-256·HMAC이 Node와 같다", () => {
    for (const text of ["", "kio_dev_c_gangnam", "가".repeat(100)]) {
      expect(createHash("sha256").update(text).digest("hex")).toBe(nodeCreateHash("sha256").update(text).digest("hex"));
      expect(createHmac("sha256", "dev").update(text).digest("hex")).toBe(
        nodeCreateHmac("sha256", "dev").update(text).digest("hex"),
      );
    }
    const longKey = "k".repeat(100);
    expect(createHmac("sha256", longKey).update("a").digest("base64url")).toBe(
      nodeCreateHmac("sha256", longKey).update("a").digest("base64url"),
    );
  });

  it("무작위 값과 비교 함수", () => {
    expect(randomBytes(24).toString("base64url")).toMatch(/^[\w-]{32}$/);
    expect(randomBytes(4).toString("hex")).toMatch(/^[0-9a-f]{8}$/);
    const n = randomInt(57);
    expect(n >= 0 && n < 57).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(() => timingSafeEqual(new Uint8Array([1]), new Uint8Array([1, 2]))).toThrow(RangeError);
    expect(() => createHash("md5")).toThrow();
  });
});
