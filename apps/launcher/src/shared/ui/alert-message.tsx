// 키오스크 화면의 오류 안내 문단. 메시지가 없을 때도 빈 알림 영역(role="alert")을 그려 두어,
// 오류가 생기면 같은 영역의 내용만 바뀌고 화면 낭독기가 그 변화를 읽게 합니다.
import { cn } from "@avocado/ui/lib/utils";

export function AlertMessage({ message, className }: { message?: string; className?: string }) {
  return (
    <p
      role="alert"
      className={cn(
        // 메시지가 있으면 붉은 상자, 없으면 화면에서 숨깁니다(sr-only라 자리도 차지하지 않음).
        message ? "rounded-[10px] border border-destructive/60 bg-destructive/10 p-4 text-destructive" : "sr-only",
        className,
      )}
    >
      {message}
    </p>
  );
}
