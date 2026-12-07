// 알림(토스트) 영역입니다. shadcn 원본은 next-themes로 테마를 따르지만, 이 프로젝트는 테마 기능이 없어 밝은 테마로 고정했습니다.
"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      // 화면 낭독기가 알림 영역을 "알림"으로 읽게 합니다(기본값은 영어 Notifications).
      containerAriaLabel="알림"
      className="toaster group"
      // 종류별 아이콘을 lucide로 맞춥니다.
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      // 알림 색을 공통 테마 변수(팝오버 색)로 맞춥니다. CSS 변수 이름은 CSSProperties 타입에 없어 단언으로 알려 줍니다.
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
