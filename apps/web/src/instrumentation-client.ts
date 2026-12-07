// 브라우저에서 앱이 시작될 때 Next.js가 가장 먼저 실행하는 파일입니다.
import { initAnalytics } from "@/shared/lib/analytics";
import { initMonitoring } from "@/shared/lib/monitoring";

// 오류 모니터링을 준비합니다(DSN이 있을 때만 동작, 첫 화면 뒤에 Sentry를 늦게 받음).
initMonitoring();
// 방문 통계도 첫 화면을 막지 않게 뒤에서 시작합니다(void는 결과를 기다리지 않는다는 표시).
void initAnalytics();
