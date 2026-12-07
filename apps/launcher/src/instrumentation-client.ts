// 브라우저에서 앱이 시작될 때 Next.js가 가장 먼저 실행하는 파일입니다. 오류 모니터링을 준비합니다(DSN이 있을 때만 동작).
import { initMonitoring } from "@/shared/lib/monitoring";

// 첫 화면을 그린 뒤 한가할 때 Sentry를 따로 받습니다(첫 화면 번들을 늘리지 않음).
initMonitoring();
