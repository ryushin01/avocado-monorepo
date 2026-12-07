"use client";

import { Disc3, Expand, PanelLeft, Plus, RotateCw, Search, type LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";

import { Button } from "@avocado/ui/components/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@avocado/ui/components/dialog";
import { useSidebar } from "@avocado/ui/components/sidebar";
import { cn } from "@avocado/ui/lib/utils";

import { NAV_ICONS } from "../model/nav-icons";
import { findNavItem, type NavItem } from "../model/navigation";
import {
  WHEEL_GROUP_LABEL,
  accumulateWheel,
  isWheelShortcut,
  itemPosition,
  keyStep,
  wrapIndex,
  type WheelGroup,
} from "../model/wheel";

// 휠에 올라가는 항목 하나.
type WheelItem = {
  id: string;
  label: string;
  group: WheelGroup;
  icon: LucideIcon;
  run: () => void;
  // 지금 보고 있는 화면의 메뉴.
  current?: boolean;
  // 실행하면 초점이 다른 곳(대화상자·검색칸)으로 가므로 휠을 닫을 때 트리거로 되돌리지 않습니다.
  movesFocus?: boolean;
};

// 원 중심에서 항목 중심까지의 거리(px).
const RADIUS = 128;
// 원 지름(px): 항목(44px)이 원 안쪽에 여유 있게 들어가는 크기. 좁은 화면은 다이얼로그 최대 폭(화면 - 2rem)을 따릅니다.
const SIZE = 2 * (RADIUS + 40);

// 휠 메뉴: Surface Dial의 원형 메뉴처럼 원 위의 항목을 고릅니다.
// - 열기: 오른쪽 아래 휠 버튼을 누르는 순간(마우스·터치) 또는 Alt+W(맥은 Option+W).
// - 실행: 휠 버튼을 누른 채 항목까지 끌어 떼거나, 열린 뒤 항목을 눌렀다 떼면 실행합니다. 항목이 아닌 곳에서 떼면 실행하지 않습니다.
//   마우스 휠·방향키로 돌려 고를 수 있고, 키보드 사용자는 Enter·Space로 실행합니다(키보드 접근성).
// 항목은 화면 이동(역할별 메뉴), 현재 화면 동작(본문의 `data-wheel-action` 버튼·검색·새로 고침), 보기 설정 순서입니다.
export function CommandWheel({ navItems }: { navItems: NavItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<WheelItem[]>([]);
  const [active, setActive] = useState(0);
  // 마우스 휠에서 아직 칸으로 넘기지 못한 나머지 값.
  const wheelRest = useRef(0);
  // 닫힌 뒤에 실행할 항목.
  const pending = useRef<WheelItem | null>(null);
  // 항목 버튼들(방향키로 초점을 옮길 때 씁니다).
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // 휠 버튼(닫을 때 초점을 돌려줄 곳).
  const trigger = useRef<HTMLButtonElement>(null);
  // 휠 버튼을 누른 채 끄는 중인지. 버튼에서 그냥 떼면(짧게 누름) 휠을 연 채로 둡니다.
  const dragging = useRef(false);

  function buildItems(): WheelItem[] {
    const current = findNavItem(pathname);
    const nav: WheelItem[] = navItems.map((item) => ({
      id: `nav:${item.href}`,
      label: item.title,
      group: "nav",
      icon: NAV_ICONS[item.icon],
      current: current?.href === item.href,
      // 화면 이동 항목은 해당 주소로 이동합니다.
      run: () => router.push(item.href),
    }));

    // 지금 화면의 본문에서 휠에 올릴 버튼(등록 버튼 등)과 검색칸을 찾습니다.
    const main = document.getElementById("main");
    const page: WheelItem[] = [];
    main?.querySelectorAll<HTMLElement>("[data-wheel-action]").forEach((element, index) => {
      const label = element.getAttribute("aria-label") ?? element.textContent?.trim();
      if (!label) return;
      page.push({
        id: `page:${index}`,
        label,
        group: "page",
        icon: Plus,
        movesFocus: true,
        run: () => element.click(),
      });
    });
    const search = main?.querySelector<HTMLInputElement>('input[type="search"]');
    if (search) {
      page.push({
        id: "page:search",
        label: "검색",
        group: "page",
        icon: Search,
        movesFocus: true,
        run: () => search.focus(),
      });
    }
    // 현재 화면을 서버 데이터로 다시 그립니다.
    page.push({ id: "page:refresh", label: "새로 고침", group: "page", icon: RotateCw, run: () => router.refresh() });

    const fullscreen = Boolean(document.fullscreenElement);
    const view: WheelItem[] = [
      { id: "view:sidebar", label: "사이드바 접기·펴기", group: "view", icon: PanelLeft, run: toggleSidebar },
      {
        id: "view:fullscreen",
        label: fullscreen ? "전체 화면 끝내기" : "전체 화면",
        group: "view",
        icon: Expand,
        run: () => {
          // 전체 화면을 지원하지 않거나(iOS Safari) 막아도(권한·iframe) 화면은 그대로 둡니다.
          if (!document.fullscreenEnabled) return;
          const request = fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen();
          request.catch(() => {});
        },
      },
    ];
    return [...nav, ...page, ...view];
  }

  function changeOpen(next: boolean) {
    if (next) {
      const list = buildItems();
      setItems(list);
      setActive(
        Math.max(
          0,
          list.findIndex((item) => item.current),
        ),
      );
      wheelRest.current = 0;
      pending.current = null;
    }
    setOpen(next);
  }

  // Alt+W를 누르면 휠을 열거나 닫습니다.
  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (!isWheelShortcut(event)) return;
    event.preventDefault();
    changeOpen(!open);
  });

  // 창 전체에서 단축키를 받습니다.
  useEffect(() => {
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  function move(step: number) {
    if (items.length === 0 || step === 0) return;
    const next = wrapIndex(active + step, items.length);
    setActive(next);
    buttons.current[next]?.focus();
  }

  function runItem(item: WheelItem) {
    pending.current = item;
    setOpen(false);
  }

  // 휠 버튼을 누르는 순간 엽니다. 터치는 누른 요소가 포인터를 붙잡으므로 놓아 주어야 손가락 아래 항목이 hover·뗌을 받습니다.
  function handleTriggerPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragging.current = true;
    changeOpen(true);
  }

  // 키보드(Enter·Space)로 누른 클릭만 받습니다. 마우스·터치는 pointerdown에서 이미 열었습니다.
  function handleTriggerClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) changeOpen(true);
  }

  function itemIndexAt(target: EventTarget | null) {
    const index =
      target instanceof Element ? target.closest<HTMLElement>("[data-wheel-index]")?.dataset.wheelIndex : undefined;
    return index === undefined ? -1 : Number(index);
  }

  // 마우스·손가락 아래 항목을 바로 강조합니다(터치는 끄는 동안 hover가 늦게 오기도 해서 이동마다 직접 봅니다).
  // 키보드 초점도 함께 옮겨, 이어서 Enter를 누르면 강조한 항목이 실행되게 합니다.
  const onPointerMove = useEffectEvent((event: globalThis.PointerEvent) => {
    const index = itemIndexAt(event.target);
    if (index < 0 || index === active) return;
    setActive(index);
    buttons.current[index]?.focus({ preventScroll: true });
  });

  // 휠이 열린 동안 어디서 떼든 받습니다: 항목 위면 실행, 휠 버튼에서 끌어온 게 아니고 원 밖이면 닫습니다.
  const onPointerUp = useEffectEvent((event: globalThis.PointerEvent) => {
    const fromTrigger = dragging.current;
    dragging.current = false;
    const index = itemIndexAt(event.target);
    const insideWheel = event.target instanceof Element && event.target.closest('[data-slot="dialog-content"]');
    if (index >= 0) {
      runItem(items[index]);
    } else if (!fromTrigger && !insideWheel) {
      changeOpen(false);
    }
  });

  // 휠이 열려 있는 동안 어디서 포인터를 움직이거나 떼든 받습니다.
  useEffect(() => {
    if (!open) return;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [open]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = keyStep(event.key);
    if (step !== 0) {
      event.preventDefault();
      move(step);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      move((event.key === "Home" ? 0 : items.length - 1) - active);
    }
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    const { steps, rest } = accumulateWheel(wheelRest.current, event.deltaY || event.deltaX);
    wheelRest.current = rest;
    move(steps);
  }

  const activeItem = items.at(active);

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      // 바깥을 눌렀을 때 닫기는 위의 pointerup에서 직접 합니다(휠 버튼을 누른 채 끄는 동안 닫히지 않게).
      disablePointerDismissal
      onOpenChangeComplete={(isOpen) => {
        // 휠이 다 닫힌 뒤에 실행해야 새 대화상자·검색칸의 초점을 휠이 다시 가져가지 않습니다.
        const item = pending.current;
        if (isOpen || !item) return;
        pending.current = null;
        item.run();
      }}
    >
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        size="icon-lg"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Alt+W"
        onPointerDown={handleTriggerPointerDown}
        onClick={handleTriggerClick}
        // 누른 채 끄는 동안 터치 스크롤·확대가 끼어들어 포인터가 취소되지 않게 합니다.
        className="fixed right-4 bottom-4 z-20 size-11 touch-none select-none"
      >
        <Disc3 aria-hidden />
        <span className="sr-only">휠 메뉴 열기 (Alt+W)</span>
      </Button>
      <DialogContent
        initialFocus={() => buttons.current[active] ?? true}
        finalFocus={() => (pending.current?.movesFocus ? false : (trigger.current ?? true))}
        onKeyDown={handleKeyDown}
        onWheel={handleWheel}
        showCloseButton={false}
        style={{ width: SIZE, height: SIZE }}
        className="flex items-center justify-center rounded-full p-0"
      >
        {/* 원 크기와 안쪽 점선은 항목 반지름(RADIUS)에서 계산합니다. */}
        <div
          aria-hidden
          className="absolute rounded-full border border-dashed border-border"
          style={{ inset: SIZE / 2 - RADIUS }}
        />
        {/* 항목 목록은 원 전체에 겹쳐 두어, 가운데 글 상자가 정확히 원 중심에 오게 합니다. */}
        <ul aria-label="휠 메뉴 항목" className="absolute inset-0">
          {items.map((item, index) => {
            const { x, y } = itemPosition(index, items.length, RADIUS);
            const Icon = item.icon;
            const selected = index === active;
            return (
              <li
                key={item.id}
                className="absolute top-1/2 left-1/2"
                style={{ transform: `translate(calc(${x}px - 50%), calc(${y}px - 50%))` }}
              >
                <Button
                  ref={(element) => {
                    buttons.current[index] = element;
                  }}
                  type="button"
                  variant={selected ? "default" : "outline"}
                  size="icon-lg"
                  tabIndex={selected ? 0 : -1}
                  aria-label={`${WHEEL_GROUP_LABEL[item.group]}: ${item.label}`}
                  aria-current={item.current ? "page" : undefined}
                  data-group={item.group}
                  data-wheel-index={index}
                  onFocus={() => setActive(index)}
                  // 마우스·터치는 위의 pointerup(뗌)에서 실행하고, 여기서는 키보드(Enter·Space)만 받습니다.
                  onClick={(event) => {
                    if (event.detail === 0) runItem(item);
                  }}
                  className={cn(
                    "size-11 rounded-full",
                    item.group !== "nav" && "border-dashed",
                    item.current && !selected && "border-foreground",
                  )}
                >
                  <Icon aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
        {/* 가운데 글 상자는 목록 위에 쌓아 닫기 버튼을 누를 수 있게 합니다(항목과는 겹치지 않는 크기). */}
        <div className="relative flex w-36 flex-col items-center gap-1 text-center">
          <DialogTitle className="font-mono text-xs font-normal text-muted-foreground">
            {activeItem ? WHEEL_GROUP_LABEL[activeItem.group] : "휠 메뉴"}
          </DialogTitle>
          <p aria-hidden className="text-base leading-tight font-semibold break-keep">
            {activeItem?.label}
          </p>
          <DialogDescription className="mt-1 text-xs leading-snug break-keep">항목 위에서 떼면 실행</DialogDescription>
          <DialogClose render={<Button variant="ghost" size="sm" className="mt-1" />}>닫기</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
