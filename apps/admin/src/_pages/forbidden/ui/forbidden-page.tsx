import Link from "next/link";
import { House, ShieldAlert } from "lucide-react";

import { buttonVariants } from "@avocado/ui/components/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@avocado/ui/components/card";

// 권한이 없는 화면에 들어왔을 때의 안내. 대시보드로 돌아가는 링크를 둡니다.
export function ForbiddenPage() {
  return (
    <main id="main" tabIndex={-1} className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="size-5 text-destructive" />
            접근 권한이 없습니다
          </CardTitle>
          <CardDescription>이 페이지는 관리자만 이용할 수 있습니다.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/" className={buttonVariants()}>
            <House />
            대시보드로 이동
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
