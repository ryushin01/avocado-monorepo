// 백오피스에 닿지 못해 함께 배포한 카탈로그로 게임 목록을 보여 줄 때의 안내입니다. role="status"로 알립니다.
import { CloudOff } from "lucide-react";

export function OfflineDataNotice() {
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-[10px] border border-amber-300/40 bg-amber-300/10 p-4 text-base text-amber-100"
    >
      <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>
        <strong className="font-semibold">오프라인 데이터로 표시 중</strong> · 매장 시스템에 연결할 수 없어 저장해 둔
        게임 목록을 보여 드립니다. 이용 가능 여부는 직원에게 문의해 주세요.
      </span>
    </p>
  );
}
