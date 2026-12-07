"use client";

import { PageHeader } from "@/widgets/site-header";
import { ErrorNotice } from "@/shared/ui/error-notice";

export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-8">
      <PageHeader title="ERROR" />
      <ErrorNotice error={error} retry={retry} />
    </div>
  );
}
