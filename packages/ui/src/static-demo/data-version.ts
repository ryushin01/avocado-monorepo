// 정적 데모의 "데이터 버전" 저장소입니다. 데이터가 바뀔 때마다 숫자를 올리고, 구독한 화면에 알립니다.
// 데모 라우터가 useSyncExternalStore로 이 숫자를 읽어, 바뀌면 화면을 다시 그립니다.
let version = 0;
// 알림을 받을 함수 목록. Set이라 같은 함수를 두 번 넣어도 한 번만 들어갑니다.
const listeners = new Set<() => void>();

// 데이터가 바뀌었음을 알립니다.
export function notifyDataChanged() {
  version += 1;
  for (const listener of listeners) listener();
}

// 알림을 받겠다고 등록하고, 등록을 해제하는 함수를 돌려줍니다(useSyncExternalStore가 요구하는 모양).
export function subscribeDataVersion(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// 지금 버전 숫자를 읽습니다.
export const getDataVersion = () => version;
