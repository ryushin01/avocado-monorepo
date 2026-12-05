import { demoBackofficeUrl, isDemoMode, isStaticDemo } from "@/shared/config";

/**
 * 공개 데모에서만 보이는 안내 띠. 손님 화면을 가리지 않게 한 줄로 짧게 둔다.
 * 화면 위쪽 main 밖에 있으므로 이름 붙은 보조 랜드마크(aside)로 둬서, 랜드마크로 훑는 화면 낭독기 사용자도 찾게 한다.
 */
export function DemoNotice() {
  if (!isDemoMode()) return null;
  const backofficeUrl = demoBackofficeUrl();
  if (isStaticDemo()) {
    // 정적 데모는 이 브라우저 안의 가짜 백오피스가 응답해 백오피스 데모와 이어지지 않는다.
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
  return (
    <aside
      aria-label="공개 데모 안내"
      className="border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-center text-sm text-amber-100"
    >
      <p>
        <strong className="font-semibold">공개 데모</strong> · 매장과 손님은 가상 데이터이고, 30분마다 처음 상태로
        돌아갑니다.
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
