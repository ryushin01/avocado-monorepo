// 인원을 +/- 단추로 정하는 조작부입니다. 값은 숨은 input으로 폼에 실려 서버 액션에 갑니다.
"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@avocado/ui/components/button";
import { cn } from "@avocado/ui/lib/utils";

import { kioskOutlineButton } from "./kiosk-header";

// name은 폼 값 이름, labelledBy는 이름표 요소 id입니다.
export function PartySizeStepper({
  name,
  defaultValue = 2,
  labelledBy,
}: {
  name: string;
  defaultValue?: number;
  labelledBy?: string;
}) {
  // 인원은 1~20명으로 맞춥니다.
  const [value, setValue] = useState(defaultValue);
  const set = (n: number) => setValue(Math.min(20, Math.max(1, n)));
  // 묶음에 이름을 붙여 화면 낭독기가 "인원" 그룹으로 읽게 합니다.
  return (
    <div
      className="flex items-center gap-4"
      role="group"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : "인원"}
    >
      {/* 사용자가 보는 숫자와 폼에 실리는 값을 같게 둡니다. */}
      <input type="hidden" name={name} value={value} />
      <Button
        type="button"
        variant="outline"
        className={cn(kioskOutlineButton, "size-14")}
        onClick={() => set(value - 1)}
        aria-label="인원 줄이기"
      >
        <Minus className="size-6" strokeWidth={1.5} />
        {/* 숫자가 바뀌면 화면 낭독기가 정중하게 읽어 줍니다(aria-live). */}
      </Button>
      <span className="w-24 text-center text-4xl tabular-nums" aria-live="polite">
        {value}명
      </span>
      <Button
        type="button"
        variant="outline"
        className={cn(kioskOutlineButton, "size-14")}
        onClick={() => set(value + 1)}
        aria-label="인원 늘리기"
      >
        <Plus className="size-6" strokeWidth={1.5} />
      </Button>
    </div>
  );
}
