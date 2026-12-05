/** 정적 데모에서 데이터가 바뀐 횟수. 서버 액션의 revalidatePath가 올리고, 화면은 바뀌면 다시 푼다. */
let version = 0;
const listeners = new Set<() => void>();

export function notifyDataChanged() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeDataVersion(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getDataVersion = () => version;
