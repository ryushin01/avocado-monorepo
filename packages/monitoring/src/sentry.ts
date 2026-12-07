// Sentry SDK에서 쓰는 함수만 다시 내보내는 파일입니다. client.ts가 import("./sentry")로 늦게 받아 첫 화면 번들에서 빠집니다.
export { captureException, init, withScope } from "@sentry/nextjs";
