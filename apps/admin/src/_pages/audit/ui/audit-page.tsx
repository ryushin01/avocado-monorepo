import { Suspense } from "react";

import { PageHeading } from "@/widgets/app-shell";
import { AuditList } from "./audit-list";
import { requireRole } from "@/server/auth/guard";
import { listAuditLogs } from "@/server/audit/data";
import { loadPage } from "@/shared/lib/list";
import { ListEmpty, ListSkeleton } from "@/shared/ui/list-empty";
import { ListPagination } from "@/shared/ui/list-pagination";

// 화면 설명 문구. 기록은 고치거나 지울 수 없다는 점을 함께 알립니다.
const DESCRIPTION = "누가 언제 재고·게임·매장·직원·키오스크 토큰을 바꿨는지 봅니다. 기록은 고치거나 지울 수 없습니다.";

// 변경 이력 화면. 관리자만 볼 수 있고, 목록은 쪽 단위로 받아 옵니다.
export default function AuditPage({ searchParams }: PageProps<"/audit">) {
  return (
    // 조회하는 동안 제목과 뼈대를 먼저 보여 줍니다.
    <Suspense
      fallback={
        <>
          <PageHeading icon="audit" title="변경 이력" />
          <ListSkeleton />
        </>
      }
    >
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}

// 권한 확인과 쪽 조회는 요청마다 일어나므로 Suspense 안쪽에서 합니다.
async function AuditContent({ searchParams }: Pick<PageProps<"/audit">, "searchParams">) {
  // 변경 이력은 관리자만 볼 수 있습니다.
  await requireRole(["admin"]);
  const params = await searchParams;
  // 주소의 쪽 번호로 이력을 한 쪽 읽습니다.
  const { first, current, page, pageCount } = await loadPage(params, listAuditLogs);

  return (
    <>
      <PageHeading icon="audit" title="변경 이력" description={DESCRIPTION} />
      {first.total === 0 ? (
        <ListEmpty title="아직 기록이 없습니다" description="재고·게임·매장·직원을 바꾸면 여기에 남습니다." />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">총 {first.total}건</p>
          <AuditList entries={current.items} />
          <ListPagination page={page} pageCount={pageCount} path="/audit" params={{}} />
        </>
      )}
    </>
  );
}
