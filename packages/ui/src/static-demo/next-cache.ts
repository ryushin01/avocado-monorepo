// 정적 데모 빌드에서 `next/cache` 대신 쓴다. 서버 액션의 revalidatePath는 브라우저에서 화면을 다시 풀게 알린다.
import { notifyDataChanged } from "./data-version";

export function revalidatePath(): void {
  notifyDataChanged();
}
export const revalidateTag = revalidatePath;
export const updateTag = revalidatePath;
export const refresh = revalidatePath;
