import { describe, expect, it, vi } from "vitest";

import { createPullTracker, PULL_THRESHOLD } from "./pull-to-refresh";

function setup(atTop = true) {
  const top = { value: atTop };
  const onPull = vi.fn<(distance: number) => void>();
  const onRefresh = vi.fn<() => void>();
  const tracker = createPullTracker({ atTop: () => top.value, onPull, onRefresh });
  return { top, onPull, onRefresh, tracker };
}

describe("당겨서 새로 고침 계산", () => {
  it("맨 위에서 임계 거리 넘게 당겼다 놓으면 새로 고친다", () => {
    const { tracker, onPull, onRefresh } = setup();
    tracker.start(100, 1);
    tracker.move(100 + PULL_THRESHOLD * 2);
    expect(onPull).toHaveBeenLastCalledWith(PULL_THRESHOLD);
    tracker.end();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    // 손을 떼면 진행 표시가 돌아가게 0을 알린다.
    expect(onPull).toHaveBeenLastCalledWith(0);
  });

  it("조금만 당기거나 위로 밀면 새로 고치지 않는다", () => {
    const { tracker, onPull, onRefresh } = setup();
    tracker.start(100, 1);
    tracker.move(100 + PULL_THRESHOLD);
    tracker.end();
    tracker.start(100, 1);
    tracker.move(20);
    expect(onPull).toHaveBeenLastCalledWith(0);
    tracker.end();
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("아무리 당겨도 진행 표시는 최대 거리에서 멈춘다", () => {
    const { tracker, onPull } = setup();
    tracker.start(0, 1);
    tracker.move(5000);
    expect(onPull).toHaveBeenLastCalledWith(112);
  });

  it("스크롤이 맨 위가 아니거나 두 손가락이면 당김으로 보지 않는다", () => {
    const scrolled = setup(false);
    scrolled.tracker.start(0, 1);
    scrolled.tracker.move(400);
    scrolled.tracker.end();
    expect(scrolled.onPull).not.toHaveBeenCalled();
    expect(scrolled.onRefresh).not.toHaveBeenCalled();

    const pinch = setup();
    pinch.tracker.start(0, 2);
    pinch.tracker.move(400);
    pinch.tracker.end();
    expect(pinch.onRefresh).not.toHaveBeenCalled();
  });

  it("당기는 도중 스크롤이 생기면 당김을 거둔다", () => {
    const { tracker, top, onPull, onRefresh } = setup();
    tracker.start(0, 1);
    tracker.move(400);
    top.value = false;
    tracker.move(420);
    expect(onPull).toHaveBeenLastCalledWith(0);
    tracker.end();
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
