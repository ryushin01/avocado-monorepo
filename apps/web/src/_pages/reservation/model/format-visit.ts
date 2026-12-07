// 방문 시각 적기("12월 8일 (화) 14:30"). 보는 기기의 시간대와 관계없이 항상 한국 시간으로 적습니다.
// 날짜 부분: 월·일·요일
const DATE = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "short",
});
// 시각 부분: 24시간제 두 자리
const TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// 두 형식을 이어 한 줄로 만듭니다.
export const formatVisit = (iso: string) => `${DATE.format(new Date(iso))} ${TIME.format(new Date(iso))}`;
