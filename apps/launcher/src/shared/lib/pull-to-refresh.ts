// 당겨서 새로 고침의 손가락 계산입니다. 화면(DOM)을 모르는 순수 로직이라 단위 테스트로 검증합니다.

// 이만큼(화면에 보이는 거리, px) 넘게 당겼다 놓으면 새로 고칩니다.
export const PULL_THRESHOLD = 72;
// 진행 표시가 내려오는 최대 거리
const PULL_MAX = 112;
// 손가락이 움직인 거리의 절반만 따라가 당기는 느낌(저항)을 줍니다.
const RESISTANCE = 0.5;

type PullHandlers = {
  // 스크롤이 맨 위인지
  atTop: () => boolean;
  // 당긴 거리가 바뀔 때(0이면 손을 뗌)
  onPull: (distance: number) => void;
  onRefresh: () => void;
};

// 터치 시작·이동·끝을 받아 당긴 거리를 알리고, 임계 거리를 넘겨 놓으면 새로 고침을 부릅니다.
export function createPullTracker({ atTop, onPull, onRefresh }: PullHandlers) {
  // 당김이 시작된 손가락 위치. 당김이 아니면 null
  let startY: number | null = null;
  let distance = 0;
  return {
    start(y: number, fingers: number) {
      // 맨 위가 아니거나 두 손가락(확대)이면 당김으로 보지 않습니다.
      startY = fingers === 1 && atTop() ? y : null;
      distance = 0;
    },
    move(y: number) {
      if (startY === null) return;
      // 당기다 위로 올려 스크롤이 생기면 당김을 거둡니다.
      distance = atTop() ? Math.min(PULL_MAX, Math.max(0, (y - startY) * RESISTANCE)) : 0;
      onPull(distance);
    },
    end() {
      if (startY === null) return;
      startY = null;
      if (distance >= PULL_THRESHOLD) onRefresh();
      distance = 0;
      onPull(0);
    },
  };
}
