// 홍보 사이트의 Sentry 설정. 개인정보를 모으지 않는 규칙은 @avocado/monitoring에 모았고, DSN이 없으면 아무것도 보내지 않습니다.
import { createSentryOptions } from "@avocado/monitoring/options";

export const sentryOptions = createSentryOptions({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, service: "web" });
