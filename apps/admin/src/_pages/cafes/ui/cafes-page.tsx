import { Suspense } from "react";

import { CafeList } from "./cafe-list";
import { CreateCafeDialog } from "./create-cafe-dialog";
import { PageHeading } from "@/widgets/app-shell";
import { ListSkeleton } from "@/shared/ui/list-empty";
import { requireRole } from "@/server/auth/guard";
import { listCafeOverview } from "@/server/cafes/data";

// 매장 관리 화면. 관리자만 볼 수 있습니다.
export default function CafesPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeading icon="cafes" title="매장 관리" />
          <ListSkeleton />
        </>
      }
    >
      <CafesContent />
    </Suspense>
  );
}

async function CafesContent() {
  // 사용자(쿠키)를 읽어 권한을 확인하므로 Suspense 안에서 렌더링합니다.
  await requireRole(["admin"]);
  // 매장과 보유 게임·직원·이용 중 수를 함께 읽습니다.
  const cafes = await listCafeOverview();
  const openCount = cafes.filter((c) => c.status === "open").length;

  return (
    <>
      <PageHeading
        icon="cafes"
        title="매장 관리"
        description="프랜차이즈 매장을 등록하고 정보를 고치거나 폐점 처리합니다."
        actions={<CreateCafeDialog />}
      />
      <p className="text-sm text-muted-foreground">
        운영 중 {openCount}개 · 폐점 {cafes.length - openCount}개
      </p>
      <CafeList cafes={cafes} />
    </>
  );
}
