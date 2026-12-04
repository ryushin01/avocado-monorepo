import { describe, expect, it } from "vitest";

import {
  WHEEL_STEP_DELTA,
  accumulateWheel,
  isWheelShortcut,
  itemPosition,
  keyStep,
  wrapIndex,
} from "./wheel";

describe("wrapIndex", () => {
  it("끝을 넘으면 처음으로, 처음 앞이면 끝으로 돈다", () => {
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(12, 5)).toBe(2);
  });

  it("항목이 없으면 0", () => {
    expect(wrapIndex(3, 0)).toBe(0);
  });
});

describe("itemPosition", () => {
  it("첫 칸은 12시, 네 칸 중 둘째는 3시 방향이다", () => {
    expect(itemPosition(0, 4, 100)).toEqual({ x: 0, y: -100 });
    expect(itemPosition(1, 4, 100)).toEqual({ x: 100, y: 0 });
    expect(itemPosition(2, 4, 100)).toEqual({ x: 0, y: 100 });
  });

  it("항목이 0개여도 계산이 깨지지 않는다", () => {
    expect(itemPosition(0, 0, 50)).toEqual({ x: 0, y: -50 });
  });
});

describe("accumulateWheel", () => {
  it("한 번에 크게 굴리면 여러 칸을 넘긴다", () => {
    expect(accumulateWheel(0, WHEEL_STEP_DELTA * 2 + 5)).toEqual({ steps: 2, rest: 5 });
  });

  it("잘게 오는 값은 모았다가 한 칸이 되면 넘긴다", () => {
    let state = accumulateWheel(0, 15);
    expect(state.steps).toBe(0);
    state = accumulateWheel(state.rest, 15);
    expect(state.steps).toBe(0);
    state = accumulateWheel(state.rest, 15);
    expect(state).toEqual({ steps: 1, rest: 5 });
  });

  it("반대로 굴리면 반시계 방향으로 넘긴다", () => {
    expect(accumulateWheel(0, -WHEEL_STEP_DELTA)).toEqual({ steps: -1, rest: 0 });
  });
});

describe("keyStep", () => {
  it("아래·오른쪽은 다음, 위·왼쪽은 이전, 나머지 키는 움직이지 않는다", () => {
    expect(keyStep("ArrowDown")).toBe(1);
    expect(keyStep("ArrowRight")).toBe(1);
    expect(keyStep("ArrowUp")).toBe(-1);
    expect(keyStep("ArrowLeft")).toBe(-1);
    expect(keyStep("Enter")).toBe(0);
  });
});

describe("isWheelShortcut", () => {
  const base = { altKey: true, ctrlKey: false, metaKey: false, shiftKey: false, code: "KeyW" };

  it("Alt+W만 휠 메뉴 단축키다", () => {
    expect(isWheelShortcut(base)).toBe(true);
    expect(isWheelShortcut({ ...base, altKey: false })).toBe(false);
    expect(isWheelShortcut({ ...base, ctrlKey: true })).toBe(false);
    expect(isWheelShortcut({ ...base, metaKey: true })).toBe(false);
    expect(isWheelShortcut({ ...base, shiftKey: true })).toBe(false);
    expect(isWheelShortcut({ ...base, code: "KeyQ" })).toBe(false);
  });
});
