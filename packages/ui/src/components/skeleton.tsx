// 불러오는 동안 자리를 잡아 두는 회색 상자(shadcn/ui Skeleton)입니다.
import { cn } from "cn";

// div의 모든 속성을 그대로 받습니다. className을 넘기면 기본 모양 뒤에 덧붙어 크기·색을 바꿀 수 있습니다.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  // data-slot은 부모 CSS가 이 부품을 골라 꾸밀 때 쓰는 표식입니다. 깜빡이는 효과(animate-pulse)가 기본입니다.
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

export { Skeleton };
