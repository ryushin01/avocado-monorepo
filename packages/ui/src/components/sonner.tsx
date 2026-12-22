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
          // richColors(백오피스) 글자색: sonner 기본 밝은 색은 옅은 바탕 위에서 4.5:1에 못 미친다(성공 #008a2e 4.25:1 등).
          // 바탕·테두리는 그대로 두고 글자만 같은 색 계열에서 진하게 해 모두 6:1 이상으로 맞춘다.
          "--success-text": "#006b2b",
          "--error-text": "#b00000",
          "--warning-text": "#8a4a00",
          "--info-text": "#005bb5",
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
