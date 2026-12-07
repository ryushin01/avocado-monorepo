// 브라우저 오류 모니터링: 첫 화면 뒤 Sentry를 늦게 받는 함수와 오류 화면이 부르는 보고 함수
import { createMonitoring } from "@avocado/monitoring/client";

import { sentryOptions } from "@/shared/config";

export const { initMonitoring, captureException } = createMonitoring(sentryOptions);
