// 예약 확인 흐름은 숫자 패드 입력과 단계 전환이 있어 클라이언트 컴포넌트입니다.
"use client";

import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { type ReactNode, useState, useTransition } from "react";

import type { KioskReservation } from "@avocado/domain/kiosk";
import { Badge } from "@avocado/ui/components/badge";
import { Button } from "@avocado/ui/components/button";
import { cn } from "@avocado/ui/lib/utils";

import { checkInAction, lookupReservationsAction } from "@/shared/api";
import { formatKstTime } from "@/shared/lib/format";

import { AlertMessage } from "@/shared/ui/alert-message";
import { IdleReturn } from "@/shared/ui/idle-return";
import { Keypad } from "@/shared/ui/keypad";
import { kioskOutlineButton, kioskSolidButton, MonoLabel } from "@/shared/ui/kiosk-header";

// 화면 단계: 뒷자리 입력(오류 문구 포함) → 찾은 예약 목록 → 도착 알림 완료
type Step =
  | { name: "enter"; message?: string }
  | { name: "results"; phone4: string; reservations: KioskReservation[] }
  | { name: "arrived"; reservation: KioskReservation };

// 손님 정보(가린 이름)가 보이는 화면에서 경고를 띄우기까지의 초. 다음 손님이 보지 않게 짧게 둡니다.
const RESULT_SECONDS = 30;

// 뒷자리를 넣으면 예약을 찾고, 예약마다 "도착했어요"로 도착을 알립니다.
export function ReservationFlow() {
  const [step, setStep] = useState<Step>({ name: "enter" });
  // 서버 액션을 부르는 동안 버튼을 막으려고 전환(transition)의 처리 중 상태를 씁니다.
  const [pending, startTransition] = useTransition();

  // 뒷자리로 오늘 예약을 찾습니다. 실패하면 입력 단계로 돌아가 안내합니다.
  const lookup = (phone4: string) =>
    startTransition(async () => {
      // 뒷자리로 오늘 예약을 찾습니다.
      const result = await lookupReservationsAction(phone4);
      if (!result.ok) return setStep({ name: "enter", message: "예약을 불러오지 못했습니다. 직원에게 문의해주세요." });
      setStep({ name: "results", phone4, reservations: result.data.reservations });
    });

  // 도착 알림. 서버가 다시 뒷자리를 확인하므로 찾을 때 쓴 뒷자리를 함께 보냅니다.
  const checkIn = (phone4: string, reservation: KioskReservation) =>
    startTransition(async () => {
      // 도착을 알리고 결과를 받습니다.
      const result = await checkInAction(reservation.id, phone4);
      if (!result.ok) {
        return setStep({
          name: "enter",
          message: result.error?.message ?? "도착을 알리지 못했습니다. 직원에게 문의해주세요.",
        });
      }
      setStep({ name: "arrived", reservation: result.data.reservation });
    });

  // 단계별 내용을 고릅니다.
  let content: ReactNode;
  if (step.name === "arrived") {
    content = (
      <div className="flex flex-col items-start gap-5 rounded-[10px] border border-input p-10">
        <CheckCircle2 aria-hidden strokeWidth={1} className="size-14 text-emerald-400" />
        <h2 className="text-4xl tracking-[-0.02em]">도착을 알렸습니다</h2>
        <p className="text-lg text-muted-foreground">
          {step.reservation.maskedName}님, {formatKstTime(step.reservation.startsAt)} 예약 {step.reservation.partySize}
          명. 직원이 곧 자리로 안내해드립니다.
        </p>
        <Button
          size="lg"
          className={cn(kioskSolidButton, "h-12 px-7 text-base")}
          onClick={() => setStep({ name: "enter" })}
        >
          처음으로
        </Button>
      </div>
    );
  } else if (step.name === "results") {
    const { phone4, reservations } = step;
    content = (
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl">
          뒷자리 {phone4}로 찾은 오늘 예약 {reservations.length}건
        </h2>
        {reservations.length === 0 ? (
          <p className="rounded-[10px] border border-input p-8 text-center text-lg text-muted-foreground">
            오늘 예약을 찾을 수 없습니다. 번호를 다시 확인하시거나 직원에게 문의해주세요.
          </p>
        ) : (
          <ul className="flex flex-col">
            {reservations.map((r, i) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 border-b border-input py-5">
                <div className="flex flex-1 flex-col gap-2">
                  <MonoLabel>
                    <span aria-hidden>Booking /0{i + 1}</span>
                  </MonoLabel>
                  <p className="text-2xl tracking-[-0.01em]">
                    {r.maskedName}님 · {formatKstTime(r.startsAt)} · {r.partySize}명
                  </p>
                  <div className="flex gap-1">
                    <Badge variant={r.status === "confirmed" ? "default" : "outline"}>
                      {r.status === "confirmed" ? "예약 확정" : "확정 대기"}
                    </Badge>
                    {r.arrived && <Badge variant="secondary">도착 알림 완료</Badge>}
                  </div>
                </div>
                <Button
                  size="lg"
                  className={cn(kioskSolidButton, "h-12 px-7 text-base")}
                  // 이미 도착을 알린 예약과 처리 중에는 누를 수 없습니다.
                  disabled={pending || r.arrived}
                  onClick={() => checkIn(phone4, r)}
                >
                  {pending && <Loader2 className="animate-spin" />}
                  도착했어요
                  <ArrowRight aria-hidden strokeWidth={1.5} />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Button
          variant="outline"
          size="lg"
          className={cn(kioskOutlineButton, "h-12 self-start px-7 text-base")}
          onClick={() => setStep({ name: "enter" })}
        >
          다시 입력
        </Button>
      </div>
    );
  } else {
    content = (
      <div className="flex flex-col gap-4">
        <Keypad label="예약하신 휴대전화 번호 뒷자리 4자리를 눌러주세요" disabled={pending} onComplete={lookup} />
        {pending && <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="찾는 중" />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 결과가 보이는 동안에는 30초 뒤 처음 화면으로 돌아갈지 묻습니다. */}
      {step.name !== "enter" && <IdleReturn seconds={RESULT_SECONDS} />}
      {/* 알림 영역은 단계와 관계없이 늘 그려 두고 내용만 바꿉니다. */}
      <AlertMessage message={step.name === "enter" ? step.message : undefined} className="text-center" />
      {content}
    </div>
  );
}
