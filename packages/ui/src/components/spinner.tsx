// 돌아가는 불러오기 표시입니다. role="status"라 화면 낭독기가 "불러오는 중"이라고 알려 줍니다.
import { cn } from "cn";
import { Loader2Icon } from "lucide-react";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label="불러오는 중"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
