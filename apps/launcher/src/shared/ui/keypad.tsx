// 숫자 패드는 눌린 자리를 상태로 기억하고 키보드도 받으므로 클라이언트 컴포넌트입니다.
"use client";

import { Delete } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { Button } from "@avocado/ui/components/button";
import { cn } from "@avocado/ui/lib/utils";

import { kioskOutlineButton } from "./kiosk-header";

// 1~9 키(0은 아래줄에 따로 둡니다)
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

// 전화번호 뒷자리 4자리를 누르는 큰 숫자 패드. 4자리를 채우면 바로 제출합니다. 실물 키보드의 숫자·Backspace도 받습니다.
export function Keypad({
  label,
  disabled,
  onComplete,
}: {
  label: string;
  disabled?: boolean;
  onComplete: (digits: string) => void;
}) {
  // 누른 자리들
  const [digits, setDigits] = useState("");
  const labelId = useId();
  // 4자리를 채운 뒤 제출까지 기다리는 타이머. 그 사이 화면을 떠나면 취소해, 사라진 화면에서 제출하지 않게 합니다.
  const submitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // 키 하나를 처리합니다. 처리 중(disabled)에는 무시합니다.
  const press = (key: string) => {
    if (disabled) return;
    // 한 자리 지우기·모두 지우기
    if (key === "back") return setDigits(digits.slice(0, -1));
    if (key === "clear") return setDigits("");
    // 4자리가 차면 더 받지 않습니다.
    if (digits.length === 4) return;
    const next = digits + key;
    setDigits(next);
    // 화면에 4자리를 먼저 보여 준 뒤(0.15초) 제출합니다. 부작용은 상태 갱신 함수 밖에서 한 번만 일어나게 합니다.
    if (next.length === 4) {
      submitTimer.current = setTimeout(() => {
        onComplete(next);
        setDigits("");
      }, 150);
    }
  };

  // 실물 키보드 처리기는 늘 최신 상태(digits·disabled)를 보도록 effect 이벤트로 감쌉니다.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === "Backspace") press("back");
  });
  // 리스너는 한 번만 붙이고, 화면을 떠나면 떼고 제출 타이머도 취소합니다.
  useEffect(() => {
    // 실제 키보드 숫자·지우기 입력도 받습니다.
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(submitTimer.current);
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <p className="text-center text-lg" id={labelId}>
        {label}
      </p>
      {/* 네모 칸은 보이는 표시만 하고, 화면 낭독기에는 아래 상태 문구로 몇 자리를 눌렀는지 알립니다. */}
      <div className="flex justify-center gap-3" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <span
            key={i}
            // 밑줄 칸: 아래 선만 두고, 채운 칸은 선을 밝게 합니다.
            className={cn(
              "flex h-16 w-14 items-end justify-center border-b-2 pb-1 text-4xl tabular-nums transition-colors duration-300",
              i < digits.length ? "border-foreground" : "border-input text-muted-foreground",
            )}
          >
            {digits[i] ?? ""}
          </span>
        ))}
      </div>
      {/* 화면 낭독기에 "n자리 입력: …"을 읽어 줍니다. */}
      <p role="status" className="sr-only">
        {digits ? `${digits.length}자리 입력: ${[...digits].join(" ")}` : ""}
      </p>
      {/* 숫자 키 묶음. 이름표 문구로 무엇을 입력하는지 알립니다. */}
      <div className="grid grid-cols-3 gap-3" role="group" aria-labelledby={labelId}>
        {KEYS.map((k) => (
          <Button
            key={k}
            variant="outline"
            className={cn(kioskOutlineButton, "h-16 text-2xl")}
            disabled={disabled}
            onClick={() => press(k)}
          >
            {k}
          </Button>
        ))}
        {/* 아래 줄: 모두 지우기, 0, 한 자리 지우기(아이콘만 있어 이름을 줌) */}
        <Button
          variant="ghost"
          className="h-16 rounded-[5px] text-base font-normal"
          disabled={disabled}
          onClick={() => press("clear")}
        >
          지우기
        </Button>
        <Button
          variant="outline"
          className={cn(kioskOutlineButton, "h-16 text-2xl")}
          disabled={disabled}
          onClick={() => press("0")}
        >
          0
        </Button>
        <Button
          variant="ghost"
          className="h-16 rounded-[5px]"
          disabled={disabled}
          onClick={() => press("back")}
          aria-label="한 자리 지우기"
        >
          <Delete className="size-6" strokeWidth={1.5} />
        </Button>
      </div>
    </div>
  );
}
