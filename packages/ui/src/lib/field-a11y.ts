// 입력 칸과 그 오류·도움말 문구를 화면 낭독기가 함께 읽도록 잇는 도우미입니다.
// 칸 id 하나에서 오류·설명 id를 정해진 규칙으로 만들어, 칸과 문구가 같은 id를 쓰게 합니다.
export const errorIdOf = (fieldId: string) => `${fieldId}-error`;

// 도움말(FieldDescription)의 id
export const descriptionIdOf = (fieldId: string) => `${fieldId}-description`;

// 칸에 펼쳐 넣을 aria 속성들을 만듭니다. described가 true면 도움말도 함께 읽게 잇습니다.
export function fieldA11y(fieldId: string, invalid: boolean, { described = false } = {}) {
  // 잘못된 값일 때만 오류 문구 id를 씁니다.
  const errorId = invalid ? errorIdOf(fieldId) : undefined;
  // 읽을 문구 id들을 공백으로 이어 붙입니다. filter(Boolean)은 undefined를 걸러 냅니다.
  const describedBy = [described ? descriptionIdOf(fieldId) : undefined, errorId].filter(Boolean).join(" ");
  return {
    // false 대신 undefined를 주면 속성 자체가 빠져, 정상일 때 "잘못됨 아님"을 굳이 읽지 않습니다.
    "aria-invalid": invalid || undefined,
    // 오류 문구를 가리킵니다(KWCAG 7.3.1).
    "aria-errormessage": errorId,
    // 읽을 것이 없으면 속성을 뺍니다.
    "aria-describedby": describedBy || undefined,
  };
}
