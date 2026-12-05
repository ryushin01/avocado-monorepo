## 요약

<!-- 무엇을 왜 바꿨는지 1~3줄 -->

## 변경 사항

-

## 화면 변경 (있을 때)

<!-- 전/후 스크린샷. 시각 회귀 기준 이미지(apps/admin/e2e/__screenshots__)를 바꿨다면 그 사실도 적어 주세요 -->

## 확인

- [ ] 루트에서 `pnpm check`(static · build · lhci · e2e · stories · visual)를 통과했습니다.
- [ ] 버그 수정이면 고치기 전에 실패하는 테스트를 넣었습니다.
- [ ] 새 라우트·상태는 오프라인 E2E(`offline.spec.ts`)와 키오스크 API는 요청 제한(`rejectOverKioskLimit`)을 확인했습니다.
- [ ] `src/db/schema.ts`를 고쳤다면 `db:generate`로 만든 마이그레이션을 함께 커밋했습니다.
- [ ] 새 컴포넌트 옆에 `<이름>.stories.tsx`를 두었고, 입력칸 레이블·오류 연결·`role="status"` 같은 접근성 규칙을 지켰습니다.
- [ ] 비밀값·`.env`를 커밋하지 않았고 `eslint-disable`·`--no-verify`로 검사를 피하지 않았습니다.
- [ ] 변경 기록은 `CHANGELOG.md`의 `[Unreleased]`에 적었습니다(버전은 릴리스 PR에서 올립니다).
