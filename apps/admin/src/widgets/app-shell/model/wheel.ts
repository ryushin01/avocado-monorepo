// 휠 메뉴(Surface Dial의 원형 메뉴처럼 돌려서 고르는 메뉴)의 계산. 화면 그리기와 떨어진 순수 함수만 두어 단위 테스트로 확인합니다.
// 항목 묶음: 화면 이동 · 현재 화면 · 보기.
export type WheelGroup = "nav" | "page" | "view";

// 묶음 이름(화면 낭독기와 가운데 글 상자에 보입니다).
export const WHEEL_GROUP_LABEL: Record<WheelGroup, string> = {
  nav: "화면 이동",
  page: "현재 화면",
  view: "보기",
};

// 마우스 휠을 이만큼(px) 굴리면 한 칸 넘어갑니다. 트랙패드처럼 잘게 오는 값은 모아서 셉니다.
export const WHEEL_STEP_DELTA = 40;

// 원형으로 이어지도록 index를 0 ~ count-1 사이로 돌립니다.
export function wrapIndex(index: number, count: number) {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

// 12시 방향에서 시계 방향으로 index번째 칸의 중심 좌표(원 중심 기준, px).
export function itemPosition(index: number, count: number, radius: number) {
  const angle = (2 * Math.PI * index) / Math.max(count, 1);
  // 반올림으로 생기는 -0은 0으로 맞춥니다(스타일 문자열에 "-0px"이 찍히지 않게).
  const round = (value: number) => Math.round(value * 100) / 100 + 0;
  return { x: round(radius * Math.sin(angle)), y: round(-radius * Math.cos(angle)) };
}

// 지금까지 남은 휠 값에 새 값을 더해 넘어갈 칸 수와 다음에 이어 쓸 나머지를 돌려줍니다.
export function accumulateWheel(rest: number, delta: number) {
  const total = rest + delta;
  const steps = Math.trunc(total / WHEEL_STEP_DELTA);
  return { steps, rest: total - steps * WHEEL_STEP_DELTA };
}

// 방향키로 움직일 칸 수. 위·왼쪽은 반시계, 아래·오른쪽은 시계 방향.
export function keyStep(key: string) {
  if (key === "ArrowRight" || key === "ArrowDown") return 1;
  if (key === "ArrowLeft" || key === "ArrowUp") return -1;
  return 0;
}

// 휠 메뉴 단축키: Alt+W(맥은 Option+W). 맥에서 Option+W는 `∑`를 입력하므로 key 대신 물리 키(code)를 봅니다.
export function isWheelShortcut(event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "code">) {
  return event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.code === "KeyW";
}
