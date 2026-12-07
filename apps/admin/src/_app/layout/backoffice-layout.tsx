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

// 로그인 뒤 모든 화면의 틀(사이드바·머리글·본문·명령 휠). 사용자(쿠키)를 읽는 부분만 Suspense로 감싸 나머지 화면을 막지 않습니다.
export function BackofficeLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider>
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
          {/* 본문 바로가기는 반복되는 머리글 뒤로 이동합니다. */}
          <div id="main" tabIndex={-1} className="flex flex-1 flex-col gap-4 p-4 md:p-6">
            {children}
          </div>
          {/* 오른쪽 아래 휠 버튼이 페이지 끝 내용을 가리지 않도록 비워 둡니다. */}
          <div aria-hidden className="h-16 shrink-0" />
        </SidebarInset>
        <Suspense fallback={null}>
          <UserWheel />
        </Suspense>
      </SidebarProvider>
    </TooltipProvider>
  );
}

// 현재 직원의 권한에 맞는 메뉴만 사이드바에 보입니다.
async function UserNav() {
  // 쿠키의 세션으로 지금 직원을 읽습니다.
  const user = await getCurrentUser();
  return <SidebarNav items={[...getNavItemsFor(user)]} />;
}

// 같은 메뉴를 화면 구석의 명령 휠에도 보여 줍니다.
async function UserWheel() {
  const user = await getCurrentUser();
  return <CommandWheel navItems={[...getNavItemsFor(user)]} />;
}

// 사이드바 아래 계정 영역: 직원 정보와 소속 매장 이름.
async function UserFooter() {
  // 직원과 매장 목록을 동시에 읽어 소속 매장 이름을 찾습니다.
  const [user, cafes] = await Promise.all([getCurrentUser(), listCafes()]);
  const cafeName = cafes.find((c) => c.id === user.cafeId)?.name;
  return <UserMenu user={user} cafeName={cafeName} />;
}

// 공개 데모 안내. 공유 DB 대신 임시 데이터로 보여 주는 중이면 그것도 알립니다(요청마다 확인).
async function DemoNoticeWithDbStatus() {
  if (!isDemoMode()) return null;
  // 요청 시점에 읽도록 해 DB 상태가 빌드에 굳지 않게 합니다.
  await connection();
  return <DemoNotice offline={await isDemoDbOffline()} />;
}
