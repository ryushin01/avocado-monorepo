// 모든 화면 위에 공개 데모 안내 띠를 두는 템플릿입니다(데모가 아니면 띠는 그리지 않음).
import type { ReactNode } from "react";

import { DemoNotice } from "@/shared/ui/demo-notice";

export function RootTemplate({ children }: { children: ReactNode }) {
  return (
    <>
      <DemoNotice />
      {children}
    </>
  );
}
