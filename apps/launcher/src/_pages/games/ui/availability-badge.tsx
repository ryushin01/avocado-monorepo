// 게임 카드의 이용 상태 배지. 색만으로 구분하지 않도록 아이콘과 글자를 함께 둡니다.
import { CircleCheck, Timer, Wrench } from "lucide-react";

import type { KioskGame } from "@avocado/domain/kiosk";
import { Badge } from "@avocado/ui/components/badge";

// 바로 빌릴 수 있으면 남은 박스 수까지 보여 줍니다.
export function AvailabilityBadge({ game }: { game: KioskGame }) {
  if (game.availability === "available") {
    return (
      <Badge className="bg-emerald-700 text-white">
        <CircleCheck />
        이용 가능 · 남은 {game.availableCount}개
      </Badge>
    );
  }
  // 박스가 모두 나가 있으면
  if (game.availability === "in-use") {
    return (
      <Badge variant="secondary">
        <Timer />
        모두 이용 중
      </Badge>
    );
  }
  // 점검·폐기로 쓸 수 없는 게임
  return (
    <Badge variant="outline">
      <Wrench />
      점검 중
    </Badge>
  );
}
