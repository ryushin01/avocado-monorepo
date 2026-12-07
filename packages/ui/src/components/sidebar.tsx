// 백오피스 사이드바(shadcn/ui Sidebar)입니다. 원본에서 세 가지를 고쳤습니다.
// 1) 레일(SidebarRail)을 끌어 너비를 192~384px로 바꿀 수 있고, 키보드는 좌우 화살표·Home·End로 조절합니다.
// 2) 너비와 접힘 상태를 쿠키 대신 localStorage에 저장합니다(레이아웃이 정적이라 서버가 쿠키를 읽을 수 없음).
// 3) 새로고침 때 모양이 튀지 않도록, 화면을 그리기 전에 저장된 값을 적용하는 작은 스크립트 두 개를 둡니다.
"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { useIsMobile } from "../hooks/use-mobile";
import { Button } from "./button";
import { Input } from "./input";
import { Separator } from "./separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./sheet";
import { Skeleton } from "./skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { PanelLeftIcon } from "lucide-react";

// 기본 너비, 모바일 판 너비, 아이콘만 남긴 접힌 너비
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_ICON = "3rem";
// Ctrl/⌘ + B로 접고 펼칩니다.
const SIDEBAR_KEYBOARD_SHORTCUT = "b";
// localStorage 키 이름
const SIDEBAR_WIDTH_STORAGE_KEY = "sidebar_width";
const SIDEBAR_OPEN_STORAGE_KEY = "sidebar_open";
// 미리 적용 스크립트가 저장된 너비를 넣어 두는 CSS 변수(React가 그리기 전 값)
const SIDEBAR_WIDTH_SAVED_VAR = "--sidebar-width-saved";
// 너비 조절 범위와 키보드 한 번에 움직이는 양(px)
const SIDEBAR_WIDTH_DEFAULT_PX = 256;
const SIDEBAR_WIDTH_MIN = 192;
const SIDEBAR_WIDTH_MAX = 384;
const SIDEBAR_WIDTH_KEYBOARD_STEP = 16;
// 이만큼(px) 움직여야 끌기로 봅니다. 그보다 적으면 클릭(접기)으로 처리합니다.
const SIDEBAR_DRAG_THRESHOLD = 3;

// 너비를 허용 범위 안의 정수로 맞춥니다.
const clampSidebarWidth = (width: number) =>
  Math.round(Math.min(SIDEBAR_WIDTH_MAX, Math.max(SIDEBAR_WIDTH_MIN, width)));

// 저장값이 바뀌면 알림을 받을 함수들(같은 탭 안에서 useSyncExternalStore가 다시 읽게 함)
const sidebarStoreListeners = new Set<() => void>();

function subscribeSidebarStore(listener: () => void) {
  sidebarStoreListeners.add(listener);
  return () => {
    sidebarStoreListeners.delete(listener);
  };
}

// 값을 저장하고 구독자에게 알립니다. 저장소가 막혀 있어도(사생활 보호 모드 등) 화면 동작은 이어 갑니다.
function writeSidebarStore(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  sidebarStoreListeners.forEach((listener) => listener());
}

// 저장된 너비를 읽습니다. 없거나 잘못된 값이면 null입니다.
function readSidebarWidth(): number | null {
  try {
    const saved = Number(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
    return saved > 0 ? clampSidebarWidth(saved) : null;
  } catch {
    return null;
  }
}

// 저장된 접힘 상태를 읽습니다. 저장한 적이 없으면 null입니다.
function readSidebarOpen(): boolean | null {
  try {
    const saved = localStorage.getItem(SIDEBAR_OPEN_STORAGE_KEY);
    return saved === null ? null : saved === "true";
  } catch {
    return null;
  }
}

// body 맨 앞에 두는 스크립트. 저장된 너비를 CSS 변수로 미리 넣어, 첫 화면부터 그 너비로 보이게 합니다.
function SidebarWidthScript() {
  const script = `try{var w=Number(localStorage.getItem(${JSON.stringify(SIDEBAR_WIDTH_STORAGE_KEY)}));if(w>0){var s=document.createElement("style");s.textContent=":root{${SIDEBAR_WIDTH_SAVED_VAR}:"+Math.min(${SIDEBAR_WIDTH_MAX},Math.max(${SIDEBAR_WIDTH_MIN},w))+"px}";document.head.appendChild(s)}}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

// children 바로 뒤에 두는 스크립트. 접힘으로 저장돼 있으면 사이드바 요소의 상태를 미리 접힘으로 바꿉니다.
function SidebarStateScript() {
  const script = `try{if(localStorage.getItem(${JSON.stringify(SIDEBAR_OPEN_STORAGE_KEY)})==="false"){var e=document.querySelector('[data-slot="sidebar"]');if(e){e.setAttribute("data-state","collapsed");e.setAttribute("data-collapsible",e.getAttribute("data-collapsible-mode"))}}}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

// 사이드바 부품들이 Context로 함께 읽는 값
type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  width: number | null;
  previewWidth: (width: number | null) => void;
  commitWidth: (width: number) => void;
};

// 바깥에서 쓰면 null이라 useSidebar가 오류를 냅니다.
const SidebarContext = React.createContext<SidebarContextProps | null>(null);

// SidebarProvider 안에서만 쓸 수 있는 훅
function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

// 사이드바 상태를 관리하고 하위 부품에 건네는 틀. open을 넘기면 바깥이 상태를 관리합니다(제어 컴포넌트).
function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  // 모바일에서는 판(Sheet)으로 열고 닫는 상태를 따로 둡니다.
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  // 접힘 상태: 바깥 값 → 이번에 바꾼 값 → 저장값 → 기본값 순서로 고릅니다. 서버 렌더링에서는 저장값을 null로 봅니다.
  const savedOpen = React.useSyncExternalStore(subscribeSidebarStore, readSidebarOpen, () => null);
  const [localOpen, setLocalOpen] = React.useState<boolean | null>(null);
  const open = openProp ?? localOpen ?? savedOpen ?? defaultOpen;
  // 너비: 끄는 중의 값 → 이번에 정한 값 → 저장값 순서. null이면 CSS 변수(미리 적용한 값 또는 기본 16rem)를 씁니다.
  const savedWidth = React.useSyncExternalStore(subscribeSidebarStore, readSidebarWidth, () => null);
  const [localWidth, setLocalWidth] = React.useState<number | null>(null);
  const [draggedWidth, setDraggedWidth] = React.useState<number | null>(null);
  const width = draggedWidth ?? localWidth ?? savedWidth;
  // 끌기를 마치거나 키보드로 정한 너비를 저장합니다.
  const commitWidth = React.useCallback((value: number) => {
    const next = clampSidebarWidth(value);
    setLocalWidth(next);
    writeSidebarStore(SIDEBAR_WIDTH_STORAGE_KEY, String(next));
  }, []);
  // 접힘 상태를 바꾸고 저장합니다. 함수를 받으면 지금 값으로 다음 값을 계산합니다(setState와 같은 쓰임).
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        setLocalOpen(openState);
      }
      writeSidebarStore(SIDEBAR_OPEN_STORAGE_KEY, String(openState));
    },
    [setOpenProp, open],
  );

  // 모바일이면 판을, 아니면 사이드바를 접고 펼칩니다.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open);
  }, [isMobile, setOpen, setOpenMobile]);

  // Ctrl/⌘ + B 단축키
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  // CSS가 읽는 상태 이름(data-state)
  const state = open ? "expanded" : "collapsed";

  // Context 값 객체. 값이 바뀔 때만 새로 만들어 하위 부품이 불필요하게 다시 그리지 않게 합니다(shadcn 원본 그대로).
  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      width,
      previewWidth: setDraggedWidth,
      commitWidth,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar, width, commitWidth],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        // 끄는 동안에는 너비 전환 효과를 꺼서 손을 바로 따라오게 합니다.
        data-resizing={draggedWidth !== null ? "true" : undefined}
        style={
          {
            // 너비를 정했으면 px, 아니면 미리 적용한 값(없으면 기본값)을 CSS 변수로 줍니다.
            "--sidebar-width": width !== null ? `${width}px` : `var(${SIDEBAR_WIDTH_SAVED_VAR}, ${SIDEBAR_WIDTH})`,
            "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
            ...style,
          } as React.CSSProperties
        }
        className={cn("group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar", className)}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

// 사이드바 본체. 화면 크기와 접는 방식(collapsible)에 따라 세 가지로 그립니다.
function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();

  // 접지 않는 사이드바: 그냥 세로 영역
  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        className={cn("flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground", className)}
        {...props}
      >
        {children}
      </div>
    );
  }

  // 모바일: 화면 옆에서 밀려 나오는 판. 대화상자 이름·설명은 화면 낭독기에만 들립니다.
  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>메뉴</SheetTitle>
            <SheetDescription>화면을 이동하는 메뉴입니다.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  // 데스크톱: 자리를 차지하는 빈 칸(gap)과 화면에 고정된 실제 사이드바(container) 두 겹으로 그립니다.
  return (
    <div
      className="group peer hidden text-sidebar-foreground md:block"
      // 미리 적용 스크립트가 data-state를 바꿔 두므로, 그 차이로 하이드레이션 경고가 나지 않게 합니다.
      suppressHydrationWarning
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-collapsible-mode={collapsible}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* 본문이 사이드바 너비만큼 밀리도록 자리를 잡는 투명한 칸 */}
      <div
        data-slot="sidebar-gap"
        className={cn(
          "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear in-data-[resizing=true]:transition-none",
          "group-data-[collapsible=offcanvas]:w-0",
          "group-data-[side=right]:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
        )}
      />
      {/* 화면 왼쪽(또는 오른쪽)에 고정된 실제 사이드바 */}
      <div
        data-slot="sidebar-container"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear in-data-[resizing=true]:transition-none data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex",
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
          className,
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="flex size-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

// 사이드바를 접고 펼치는 버튼(아이콘만 있어 sr-only 이름을 둠)
function SidebarTrigger({ className, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar();

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn(className)}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftIcon />
      <span className="sr-only">사이드바 접기·펼치기</span>
    </Button>
  );
}

// 사이드바 가장자리의 레일. 펼친 상태에서는 끌어서 너비를 조절하는 분리선(role="separator"),
// 접힌 상태에서는 누르면 펼치는 버튼입니다.
function SidebarRail({
  className,
  onClick,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: React.ComponentProps<"button">) {
  const { state, width, previewWidth, commitWidth, toggleSidebar } = useSidebar();
  const expanded = state === "expanded";
  // 끌기를 시작한 위치·너비·방향(오른쪽 사이드바는 반대)과, 실제로 움직였는지
  const dragRef = React.useRef<{
    startX: number;
    startWidth: number;
    direction: 1 | -1;
    moved: boolean;
  } | null>(null);
  // 끌기 직후 따라오는 click을 한 번 무시하기 위한 표시
  const skipClickRef = React.useRef(false);

  // 지금 포인터 위치로 새 너비를 계산합니다.
  const dragWidth = (clientX: number) => {
    const drag = dragRef.current;
    if (!drag) return null;
    return clampSidebarWidth(drag.startWidth + (clientX - drag.startX) * drag.direction);
  };

  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      // 펼쳤을 때만 분리선 역할과 현재 값(aria-valuenow)을 알려 줍니다.
      role={expanded ? "separator" : undefined}
      aria-orientation={expanded ? "vertical" : undefined}
      aria-valuemin={expanded ? SIDEBAR_WIDTH_MIN : undefined}
      aria-valuemax={expanded ? SIDEBAR_WIDTH_MAX : undefined}
      aria-valuenow={expanded ? (width ?? SIDEBAR_WIDTH_DEFAULT_PX) : undefined}
      aria-label={expanded ? "사이드바 너비 조절" : "사이드바 펼치기"}
      title={expanded ? "드래그: 너비 조절, 클릭: 접기" : "클릭: 사이드바 펼치기"}
      // 클릭: 끌기 직후가 아니면 접고 펼칩니다.
      onClick={(event) => {
        onClick?.(event);
        if (skipClickRef.current) {
          skipClickRef.current = false;
          return;
        }
        toggleSidebar();
      }}
      // 키보드: 좌우 화살표로 16px씩, Home·End로 최소·최대 너비로 바꿉니다.
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!expanded) return;
        const container = event.currentTarget.closest<HTMLElement>('[data-slot="sidebar-container"]');
        const current = width ?? container?.offsetWidth;
        if (current === undefined) return;
        const direction = container?.dataset.side === "right" ? -1 : 1;
        // 눌린 키에 해당하는 다음 너비. 해당 없는 키면 undefined라 그냥 넘어갑니다.
        const next = {
          ArrowLeft: current - SIDEBAR_WIDTH_KEYBOARD_STEP * direction,
          ArrowRight: current + SIDEBAR_WIDTH_KEYBOARD_STEP * direction,
          Home: SIDEBAR_WIDTH_MIN,
          End: SIDEBAR_WIDTH_MAX,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        commitWidth(next);
      }}
      // 왼쪽 버튼으로 누르면 끌기를 시작합니다. 포인터 캡처로 레일 밖으로 나가도 계속 이벤트를 받습니다.
      onPointerDown={(event) => {
        onPointerDown?.(event);
        skipClickRef.current = false;
        if (!expanded || event.button !== 0) return;
        const container = event.currentTarget.closest<HTMLElement>('[data-slot="sidebar-container"]');
        if (!container) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
          startX: event.clientX,
          startWidth: container.offsetWidth,
          direction: container.dataset.side === "right" ? -1 : 1,
          moved: false,
        };
      }}
      // 움직이는 동안 미리보기 너비만 바꿉니다(저장은 놓을 때).
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const drag = dragRef.current;
        if (!drag) return;
        if (!drag.moved && Math.abs(event.clientX - drag.startX) < SIDEBAR_DRAG_THRESHOLD) {
          return;
        }
        drag.moved = true;
        previewWidth(dragWidth(event.clientX));
      }}
      // 놓으면 움직였을 때만 너비를 저장하고, 뒤따르는 click은 건너뛰게 표시합니다.
      onPointerUp={(event) => {
        onPointerUp?.(event);
        const drag = dragRef.current;
        if (!drag) return;
        if (drag.moved) {
          skipClickRef.current = true;
          const next = dragWidth(event.clientX);
          if (next !== null) commitWidth(next);
        }
        dragRef.current = null;
        previewWidth(null);
      }}
      // 끌기가 취소되면(창 전환 등) 미리보기를 되돌립니다.
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        dragRef.current = null;
        previewWidth(null);
      }}
      className={cn(
        "absolute inset-y-0 z-20 hidden w-4 touch-none transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-sidebar-border focus-visible:outline-none focus-visible:after:bg-sidebar-ring sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "cursor-col-resize",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        className,
      )}
      {...props}
    />
  );
}

// 본문 영역(<main>). min-w-0으로 넓은 표가 페이지를 옆으로 밀어내지 않게 합니다.
function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "relative flex w-full min-w-0 flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2",
        className,
      )}
      {...props}
    />
  );
}

// 사이드바 안 입력 칸
function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("h-8 w-full bg-background shadow-none", className)}
      {...props}
    />
  );
}

// 사이드바 위쪽 영역
function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  );
}

// 사이드바 아래쪽 영역
function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  );
}

// 사이드바 구분선
function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("mx-2 w-auto bg-sidebar-border", className)}
      {...props}
    />
  );
}

// 가운데 스크롤 영역
function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}

// 메뉴 묶음
function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  );
}

// 묶음 이름표(render로 다른 요소로 그릴 수 있음)
function SidebarGroupLabel({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div"> & React.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "sidebar-group-label",
      sidebar: "group-label",
    },
  });
}

// 묶음 오른쪽 위의 버튼
function SidebarGroupAction({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "sidebar-group-action",
      sidebar: "group-action",
    },
  });
}

// 묶음 내용
function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  );
}

// 메뉴 목록(ul)
function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-0", className)}
      {...props}
    />
  );
}

// 메뉴 항목(li)
function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  );
}

// 메뉴 버튼 모양: 기본·외곽선, 크기 세 가지. 지금 화면(data-active)은 강조합니다.
const sidebarMenuButtonVariants = cva(
  "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        outline:
          "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// 메뉴 버튼. tooltip을 주면 접혔을 때(아이콘만 보일 때) 이름을 말풍선으로 보여 줍니다.
function SidebarMenuButton({
  render,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    isActive?: boolean;
    tooltip?: string | React.ComponentProps<typeof TooltipContent>;
  } & VariantProps<typeof sidebarMenuButtonVariants>) {
  const { isMobile, state } = useSidebar();
  // 툴팁이 있으면 버튼을 툴팁 여는 요소로 감쌉니다.
  const comp = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(sidebarMenuButtonVariants({ variant, size }), className),
      },
      props,
    ),
    render: !tooltip ? render : <TooltipTrigger render={render} />,
    state: {
      slot: "sidebar-menu-button",
      sidebar: "menu-button",
      size,
      active: isActive,
    },
  });

  // 툴팁 없이 그냥 버튼
  if (!tooltip) {
    return comp;
  }

  // 글자만 넘겼으면 툴팁 내용 객체로 바꿉니다.
  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip,
    };
  }

  return (
    <Tooltip>
      {comp}
      {/* 펼쳐져 있거나 모바일이면 이름이 이미 보이므로 툴팁을 숨깁니다. */}
      <TooltipContent side="right" align="center" hidden={state !== "collapsed" || isMobile} {...tooltip} />
    </Tooltip>
  );
}

// 메뉴 항목 오른쪽의 작은 버튼. showOnHover면 마우스를 올리거나 초점이 있을 때만 보입니다.
function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    showOnHover?: boolean;
  }) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          showOnHover &&
            "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "sidebar-menu-action",
      sidebar: "menu-action",
    },
  });
}

// 메뉴 항목 오른쪽의 숫자 표시
function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}

// 원본 뼈대 모양(무작위 너비를 써서 빌드가 실패하므로 앱에서는 쓰지 않고 고정 너비 Skeleton을 직접 그림)
function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && <Skeleton className="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

// 하위 메뉴 목록
function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

// 하위 메뉴 항목
function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  );
}

// 하위 메뉴 링크
function SidebarMenuSubButton({
  render,
  size = "md",
  isActive = false,
  className,
  ...props
}: useRender.ComponentProps<"a"> &
  React.ComponentProps<"a"> & {
    size?: "sm" | "md";
    isActive?: boolean;
  }) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "sidebar-menu-sub-button",
      sidebar: "menu-sub-button",
      size,
      active: isActive,
    },
  });
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  SidebarStateScript,
  SidebarWidthScript,
  useSidebar,
};
