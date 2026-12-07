// 표(shadcn/ui Table)입니다. label로 표 이름을 받고, 표가 가로로 넘칠 때만 바깥 상자가
// 이름 있는 영역(role="region", tabIndex=0)이 되어 키보드로 좌우 스크롤할 수 있게 고쳤습니다.
"use client";

import * as React from "react";
import { cn } from "cn";

function Table({ className, label, ...props }: React.ComponentProps<"table"> & { label?: string }) {
  // 넘치는지 잴 바깥 상자
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = React.useState(false);

  // 상자나 표의 크기가 바뀔 때마다 넘치는지 다시 잽니다(ResizeObserver). 1px 여유는 반올림 차이입니다.
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setScrollable(container.scrollWidth > container.clientWidth + 1));
    observer.observe(container);
    if (container.firstElementChild) observer.observe(container.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      data-slot="table-container"
      className="relative w-full overflow-x-auto rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      // 넘칠 때만 영역·초점 속성을 붙입니다. 넘치지 않는데 초점을 받으면 쓸모없는 Tab 정지점이 생깁니다.
      {...(scrollable ? { role: "region", tabIndex: 0, "aria-label": `${label ?? "표"} (좌우로 스크롤)` } : {})}
    >
      <table
        data-slot="table"
        aria-label={label}
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

// 머리 줄 묶음
function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("[&_tr]:border-b", className)} {...props} />;
}

// 본문 줄 묶음. 마지막 줄의 밑줄은 뺍니다.
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

// 합계 줄 묶음
function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
      {...props}
    />
  );
}

// 줄 하나. 마우스를 올리면 옅게 칠합니다.
function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

// 머리 칸
function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

// 본문 칸
function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0", className)}
      {...props}
    />
  );
}

// 표 설명(caption)
function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption data-slot="table-caption" className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
