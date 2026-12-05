import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { SidebarProvider } from "@avocado/ui/components/sidebar";

import { getNavItemsFor } from "../model/navigation";
import { CommandWheel } from "./command-wheel";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push, refresh }),
  usePathname: () => "/games",
}));

beforeAll(() => {
  // 사이드바의 모바일 판별이 matchMedia를 쓴다(jsdom에는 없음).
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  // jsdom에는 포인터 붙잡기 API가 없다.
  Element.prototype.hasPointerCapture = () => false;
});

beforeEach(() => {
  push.mockClear();
  refresh.mockClear();
});

function renderWheel(onCreate = vi.fn()) {
  render(
    <SidebarProvider>
      <div id="main">
        <button type="button" data-wheel-action onClick={onCreate}>
          게임 등록
        </button>
        <input type="search" aria-label="검색어" />
      </div>
      <CommandWheel navItems={getNavItemsFor({ role: "staff" })} />
    </SidebarProvider>,
  );
  return { onCreate };
}

/** 키보드(Enter·Space)로 누른 것과 같은 클릭(detail 0)으로 연다. */
function openWheel() {
  fireEvent.click(screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" }));
  return screen.findByRole("dialog");
}

describe("CommandWheel", () => {
  it("휠 버튼을 누른 채 항목까지 끌어 떼면 그 항목을 실행한다", async () => {
    renderWheel();
    fireEvent.pointerDown(screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" }), { button: 0, pointerId: 1 });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    fireEvent.pointerUp(screen.getByRole("button", { name: "화면 이동: 통계" }), { pointerId: 1 });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/stats"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("휠 버튼에서 바로 떼면 연 채로 두고, 그 뒤 원 밖에서 떼면 아무것도 실행하지 않고 닫는다", async () => {
    renderWheel();
    const trigger = screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" });
    fireEvent.pointerDown(trigger, { button: 0, pointerId: 1 });
    fireEvent.pointerUp(trigger, { pointerId: 1 });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.pointerUp(screen.getByText("항목 위에서 떼면 실행"), { pointerId: 1 });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.pointerUp(document.body, { pointerId: 1 });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(push).not.toHaveBeenCalled();
  });

  it("마우스로 옮긴 강조에 키보드 초점도 따라가, 이어서 Enter를 누르면 강조한 항목을 실행한다", async () => {
    renderWheel();
    fireEvent.pointerDown(screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" }), { button: 0, pointerId: 1 });
    await screen.findByRole("dialog");
    await waitFor(() => expect(screen.getByRole("button", { name: "화면 이동: 보드게임" })).toHaveFocus());

    const stats = screen.getByRole("button", { name: "화면 이동: 통계" });
    fireEvent.pointerMove(stats, { pointerId: 1 });
    expect(stats).toHaveFocus();

    // Enter·Space가 만드는 클릭(detail 0)은 초점이 있는 항목에서 일어난다.
    fireEvent.click(stats);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/stats"));
  });

  it("오른쪽 버튼으로 누르면 열지 않는다", () => {
    renderWheel();
    fireEvent.pointerDown(screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" }), { button: 2, pointerId: 1 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("키보드로 열면 지금 화면의 메뉴에 초점이 가고, 방향키로 돌려 Enter로 이동한다", async () => {
    renderWheel();
    await openWheel();

    const current = screen.getByRole("button", { name: "화면 이동: 보드게임" });
    await waitFor(() => expect(current).toHaveFocus());
    expect(current).toHaveAttribute("aria-current", "page");

    fireEvent.keyDown(current, { key: "ArrowRight" });
    const next = screen.getByRole("button", { name: "화면 이동: 재고 관리" });
    expect(next).toHaveFocus();

    fireEvent.click(next);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/inventory"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("역할에 없는 메뉴는 넣지 않고, 화면 동작과 보기 설정을 함께 넣는다", async () => {
    renderWheel();
    await openWheel();

    expect(screen.queryByRole("button", { name: "화면 이동: 직원 관리" })).not.toBeInTheDocument();
    for (const name of [
      "현재 화면: 게임 등록",
      "현재 화면: 검색",
      "현재 화면: 새로 고침",
      "보기: 사이드바 접기·펴기",
      "보기: 전체 화면",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("마우스 휠로 돌리고, 처음 앞으로 돌리면 끝 항목으로 이어진다", async () => {
    renderWheel();
    const dialog = await openWheel();
    await waitFor(() => expect(screen.getByRole("button", { name: "화면 이동: 보드게임" })).toHaveFocus());

    fireEvent.wheel(dialog, { deltaY: 80 });
    expect(screen.getByRole("button", { name: "화면 이동: 이용 기록" })).toHaveFocus();

    fireEvent.keyDown(dialog, { key: "Home" });
    expect(screen.getByRole("button", { name: "화면 이동: 대시보드" })).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(screen.getByRole("button", { name: "보기: 전체 화면" })).toHaveFocus();
  });

  it("현재 화면 동작은 휠을 닫은 뒤 본문의 버튼을 누르고, 검색은 검색칸으로 초점을 옮긴다", async () => {
    const { onCreate } = renderWheel();
    await openWheel();
    fireEvent.click(screen.getByRole("button", { name: "현재 화면: 게임 등록" }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));

    await openWheel();
    fireEvent.click(screen.getByRole("button", { name: "현재 화면: 검색" }));
    await waitFor(() => expect(screen.getByRole("searchbox", { name: "검색어" })).toHaveFocus());

    await openWheel();
    fireEvent.click(screen.getByRole("button", { name: "현재 화면: 새로 고침" }));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  it("Alt+W로 열고 닫으며, 다른 조합은 무시한다", async () => {
    renderWheel();
    fireEvent.keyDown(window, { code: "KeyW", ctrlKey: true, altKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { code: "KeyW", altKey: true });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { code: "KeyW", altKey: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("가운데 닫기 버튼으로 닫으면 휠 버튼으로 초점이 돌아온다", async () => {
    renderWheel();
    await openWheel();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "휠 메뉴 열기 (Alt+W)" })).toHaveFocus();
  });
});
