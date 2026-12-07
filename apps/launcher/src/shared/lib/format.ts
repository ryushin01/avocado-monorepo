// 날짜 표시 도우미. 키오스크 기기의 시간대와 관계없이 항상 한국 시간(KST)으로 적습니다.
import { tz } from "@date-fns/tz";
import { format } from "date-fns/format";
import { ko } from "date-fns/locale/ko";

// 한국 시간대와 한국어 표기(오전/오후)를 함께 넘기는 date-fns 옵션
const kst = { in: tz("Asia/Seoul"), locale: ko };

// ISO 시각을 "오후 2:30"처럼 적습니다.
export const formatKstTime = (iso: string) => format(iso, "a h:mm", kst);
