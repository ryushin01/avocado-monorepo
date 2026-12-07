// 본문 바로가기 링크입니다. 평소에는 화면에서 숨어 있다가 키보드 Tab으로 초점이 오면 왼쪽 위에 나타납니다(KWCAG 2.4.1).
function SkipLink() {
  return (
    <a
      // 각 앱 레이아웃의 <main id="main">으로 바로 건너뜁니다.
      href="#main"
      data-slot="skip-link"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-md focus:outline-none focus:ring-3 focus:ring-ring"
    >
      본문 바로가기
    </a>
  );
}

export { SkipLink };
