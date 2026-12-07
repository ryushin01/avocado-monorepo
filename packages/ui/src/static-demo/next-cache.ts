// 정적 데모용 next/cache 흉내입니다. 서버 액션이 데이터를 바꾼 뒤 부르는 revalidatePath 등을
// "데이터가 바뀌었다"는 알림으로 바꿔, 데모 라우터가 화면을 다시 그리게 합니다.
import { notifyDataChanged } from "./data-version";

export function revalidatePath(): void {
  notifyDataChanged();
}
// 이름만 다른 서버 함수들도 모두 같은 알림으로 처리합니다.
export const revalidateTag = revalidatePath;
export const updateTag = revalidatePath;
export const refresh = revalidatePath;
