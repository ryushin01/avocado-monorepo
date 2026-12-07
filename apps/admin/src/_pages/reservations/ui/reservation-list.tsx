import { CalendarX, MapPinCheck } from "lucide-react";

import { Badge } from "@avocado/ui/components/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@avocado/ui/components/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@avocado/ui/components/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@avocado/ui/components/table";

import { formatPhone } from "@/entities/guest";
import type { CafeTable } from "@/entities/cafe";
import { formatTime } from "@/shared/lib/format";
import type { Reservation } from "@/entities/reservation";

import { ReservationRowActions } from "./reservation-row-actions";
import { ReservationStatusBadge } from "@/entities/reservation";

// 도착을 알린 예약에 붙는 배지(아직 열려 있는 예약만).
function Arrived({ reservation }: { reservation: Reservation }) {
  if (!reservation.arrivedAt || !["pending", "confirmed"].includes(reservation.status)) return null;
  return (
    <Badge variant="secondary">
      <MapPinCheck />
      {formatTime(reservation.arrivedAt)} 도착
    </Badge>
  );
}

// 손님이 홍보 사이트에서 한 예약 표시.
function Online({ reservation }: { reservation: Reservation }) {
  if (reservation.source !== "online") return null;
  return <Badge variant="outline">온라인</Badge>;
}

// 하루치 예약. 데스크톱은 표, 모바일은 카드입니다. tables는 수정 창의 테이블 선택에 씁니다.
export function ReservationList({
  reservations,
  date,
  tables,
}: {
  reservations: Reservation[];
  date: string;
  tables: CafeTable[];
}) {
  if (reservations.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarX />
          </EmptyMedia>
          <EmptyTitle>예약이 없습니다</EmptyTitle>
          <EmptyDescription>
            &lsquo;예약 등록&rsquo;으로 전화 예약을 기록하세요. 손님의 온라인 예약도 여기에 들어옵니다.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <>
      {/* 데스크톱은 표로 보여 줍니다. */}
      <div className="hidden rounded-lg border md:block">
        <Table label="예약 목록">
          <TableHeader>
            <TableRow>
              <TableHead>시각</TableHead>
              <TableHead>이름</TableHead>
              <TableHead>연락처</TableHead>
              <TableHead className="text-right">인원</TableHead>
              <TableHead>테이블</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>메모</TableHead>
              <TableHead className="w-36">
                <span className="sr-only">작업</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reservations.map((r) => (
              <TableRow key={r.id} data-testid="reservation-row">
                <TableCell className="font-medium tabular-nums">{formatTime(r.startsAt)}</TableCell>
                <TableCell>{r.name}</TableCell>
                <TableCell className="tabular-nums text-muted-foreground">{formatPhone(r.phone)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.partySize}명</TableCell>
                <TableCell>{r.tableLabel ?? <span className="text-muted-foreground">미배정</span>}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <ReservationStatusBadge status={r.status} />
                    <Online reservation={r} />
                    <Arrived reservation={r} />
                  </div>
                </TableCell>
                <TableCell className="max-w-48 truncate text-muted-foreground">{r.memo ?? ""}</TableCell>
                <TableCell>
                  <ReservationRowActions reservation={r} date={date} tables={tables} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {/* 모바일은 카드 목록으로 보여 줍니다. */}
      <ItemGroup aria-label="예약 목록" className="gap-2 md:hidden">
        {reservations.map((r) => (
          <Item key={r.id} variant="outline" role="listitem">
            <ItemContent className="min-w-0 gap-1">
              <ItemTitle className="flex-wrap">
                <span className="tabular-nums">{formatTime(r.startsAt)}</span> {r.name}
                <ReservationStatusBadge status={r.status} />
                <Online reservation={r} />
                <Arrived reservation={r} />
              </ItemTitle>
              <ItemDescription>
                {r.partySize}명 · {r.tableLabel ? `${r.tableLabel} 테이블` : "테이블 미배정"} · {formatPhone(r.phone)}
                {r.memo && ` · ${r.memo}`}
              </ItemDescription>
            </ItemContent>
            <ItemActions className="self-start">
              <ReservationRowActions reservation={r} date={date} tables={tables} />
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </>
  );
}
