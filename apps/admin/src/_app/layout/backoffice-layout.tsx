import { connection } from "next/server";
import { Suspense } from "react";

import {
  AppSidebar,
  CommandWheel,
  SidebarNav,
  SidebarNavSkeleton,
  PageHeader,
  UserMenu,
  getNavItemsFor,
} from "@/widgets/app-shell";
import { SidebarInset, SidebarProvider } from "@avocado/ui/components/sidebar";
import { TooltipProvider } from "@avocado/ui/components/tooltip";
import { getCurrentUser } from "@/server/auth/current-user";
import { listCafes } from "@/server/cafes/data";
import { isDemoDbOffline } from "@/server/demo/status";
import { isDemoMode } from "@/shared/config";
import { DemoNotice } from "@/shared/ui/demo-notice";

export function BackofficeLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        {/* 사용자(쿠키)를 읽는 부분만 Suspense로 감싸 나머지 화면을 막지 않는다. */}
        <AppSidebar
          nav={
            <Suspense fallback={<SidebarNavSkeleton />}>
              <UserNav />
            </Suspense>
          }
          footer={
            <Suspense fallback={null}>
              <UserFooter />
            </Suspense>
          }
        />
        <SidebarInset>
          <PageHeader />
          <Suspense fallback={<DemoNotice />}>
            <DemoNoticeWithDbStatus />
          </Suspense>
          {/* 본문 바로가기는 반복되는 머리글 뒤로 이동한다. */}
          <div id="main" tabIndex={-1} className="flex flex-1 flex-col gap-4 p-4 md:p-6">
            {children}
          </div>
          {/* 오른쪽 아래 휠 버튼이 페이지 끝 내용을 가리지 않도록 비워 둔다. */}
          <div aria-hidden className="h-16 shrink-0" />
        </SidebarInset>
        <Suspense fallback={null}>
          <UserWheel />
        </Suspense>
      </SidebarProvider>
    </TooltipProvider>
  );
}

async function UserNav() {
  const user = await getCurrentUser();
  return <SidebarNav items={[...getNavItemsFor(user)]} />;
}

async function UserWheel() {
  const user = await getCurrentUser();
  return <CommandWheel navItems={[...getNavItemsFor(user)]} />;
}

async function UserFooter() {
  const [user, cafes] = await Promise.all([getCurrentUser(), listCafes()]);
  const cafeName = cafes.find((c) => c.id === user.cafeId)?.name;
  return <UserMenu user={user} cafeName={cafeName} />;
}

/** 공개 데모 안내. 공유 DB 대신 임시 데이터로 보여 주는 중이면 그것도 알린다(요청마다 확인). */
async function DemoNoticeWithDbStatus() {
  if (!isDemoMode()) return null;
  await connection();
  return <DemoNotice offline={await isDemoDbOffline()} />;
}
