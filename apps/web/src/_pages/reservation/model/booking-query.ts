// 온라인 예약의 주소 쿼리(?cafe=&date=&people=) 해석과 날짜 적기입니다. 모두 한국 시간(KST) 기준입니다.
import { tz } from "@date-fns/tz";
import { addDays } from "date-fns/addDays";
import { format } from "date-fns/format";
import { ko } from "date-fns/locale/ko";
import { parse } from "date-fns/parse";

import type { BookingOptions } from "@avocado/domain/booking";

// 쿼리 값 모양
type Params = Record<string, string | string[] | undefined>;
// 같은 쿼리가 여러 번 오면 첫 값만 씁니다.
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// 주소 쿼리를 검증해 값으로 바꿉니다. 백오피스가 준 선택지(options)에 없는 값은 버립니다(외부 입력 검증).
export function parseBookingQuery(params: Params, options: BookingOptions) {
  // 주소의 매장 id가 받는 매장 목록에 있을 때만 인정합니다.
  const cafe = options.cafes.find((c) => c.id === first(params.cafe));
  const rawDate = first(params.date);
  // 날짜는 받는 날짜 목록에 있을 때만 인정합니다.
  const date = rawDate && options.dates.includes(rawDate) ? rawDate : undefined;
  const people = Number(first(params.people));
  // 인원은 1명 이상, 온라인 최대 인원 이하의 정수만 인정합니다.
  const partySize = Number.isInteger(people) && people >= 1 && people <= options.maxPartySize ? people : undefined;
  // 세 값 중 하나라도 주소에 있으면 검색한 것으로 봅니다.
  // 값이 하나라도 있으면 '빈 시간 보기'를 눌러 검색한 것으로 봅니다.
  const submitted = ["cafe", "date", "people"].some((key) => first(params[key]) !== undefined);
  return { cafe, date, partySize, submitted };
}

// 해석 결과의 타입(함수 반환값에서 뽑음)
export type BookingQuery = ReturnType<typeof parseBookingQuery>;

// 한국 시간대와 한국어 표기
const kst = { in: tz("Asia/Seoul"), locale: ko };
// "2026-12-08" 글자를 한국 시간 그날 0시로 바꿉니다.
const kstDay = (date: string) => parse(date, "yyyy-MM-dd", 0, kst);

// 지금 한국 날짜
export const kstToday = (now: number = Date.now()) => format(now, "yyyy-MM-dd", kst);

// 다음 날
const nextDay = (date: string) => format(addDays(kstDay(date), 1, kst), "yyyy-MM-dd", kst);

// "12월 8일 (화) · 오늘"처럼 날짜를 적습니다. 오늘과 내일에는 꼬리표를 붙입니다.
export function formatBookingDate(date: string, today?: string) {
  const label = format(kstDay(date), "M월 d일 (EEE)", kst);
  // 오늘·내일은 날짜 뒤에 표시해 알아보기 쉽게 합니다.
  if (date === today) return `${label} · 오늘`;
  if (today && date === nextDay(today)) return `${label} · 내일`;
  return label;
}
