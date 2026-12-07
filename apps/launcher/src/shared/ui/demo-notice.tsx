// 공개 데모에서만 보이는 안내 띠입니다. 손님 화면을 가리지 않게 한 줄로 짧게 둡니다.
// 화면 위쪽 main 밖에 있으므로 이름 붙은 보조 영역(aside)으로 둬서, 영역으로 훑는 화면 낭독기 사용자도 찾게 합니다.
import { demoBackofficeUrl, isDemoMode, isStaticDemo } from "@/shared/config";

export function DemoNotice() {
  // 데모가 아니면 아무것도 그리지 않습니다.
  if (!isDemoMode()) return null;
  const backofficeUrl = demoBackofficeUrl();
  // 정적 데모는 이 브라우저 안의 가짜 백오피스가 응답하므로 백오피스 데모와 이어지지 않습니다.
  if (isStaticDemo()) {
    return (
      <aside
        aria-label="공개 데모 안내"
        className="border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-center text-sm text-amber-100"
      >
        <p>
          <strong className="font-semibold">공개 데모</strong> · 가상 데이터이며 이 브라우저에만 저장되고, 30분이 지나면
          처음 상태로 돌아갑니다. 예약 확인은 전화번호 뒷자리 1234나 5678로 해 보세요.
        </p>
      </aside>
    );
  }
  // 서버 모드 데모: 백오피스 데모 주소가 있으면 링크를 함께 보여 줍니다.
  return (
    <aside
      aria-label="공개 데모 안내"
      className="border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-center text-sm text-amber-100"
    >
      <p>
        <strong className="font-semibold">공개 데모</strong> · 매장과 손님은 가상 데이터이고, 30분마다 처음 상태로
        돌아갑니다.
        {/* 새 탭으로 여는 링크는 rel="noopener"로 원래 창을 지킵니다. */}
        {backofficeUrl && (
          <>
            {" "}
            현장 대기를 등록한 뒤{" "}
            <a
              href={backofficeUrl}
              target="_blank"
              rel="noopener"
              className="inline-block py-0.5 font-medium underline underline-offset-2 outline-none focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              백오피스 데모 (새 탭)
            </a>
            의 예약·대기 화면에서 확인해 보세요.
          </>
        )}
      </p>
    </aside>
  );
}
