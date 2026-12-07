#!/usr/bin/env node
// 타입 검사용 실행 파일입니다. `pnpm typecheck`가 `tsc7 --noEmit`으로 부릅니다.
// 편집기·ESLint는 TypeScript 6을 쓰고, 타입 검사만 별칭 패키지 typescript-7(더 빠른 네이티브 컴파일러)로 돌립니다.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

// ESM 파일에는 require가 없으므로, 패키지 위치를 찾으려고 이 파일 기준의 require를 만듭니다.
const require = createRequire(import.meta.url);
// typescript-7 패키지 폴더를 찾아 그 안의 bin/tsc 경로를 만듭니다.
const tsc = path.join(path.dirname(require.resolve("typescript-7/package.json")), "bin/tsc");
// 지금 쓰는 Node로 tsc를 실행하고, 받은 인자(--noEmit 등)를 그대로 넘깁니다. 출력은 이 터미널에 바로 보입니다.
const { status, error } = spawnSync(process.execPath, [tsc, ...process.argv.slice(2)], { stdio: "inherit" });
// 실행 자체가 안 됐으면(파일 없음 등) 오류를 그대로 던져 원인을 보여 줍니다.
if (error) throw error;
// tsc의 종료 코드를 그대로 돌려줘야 CI가 타입 오류를 실패로 압니다. 코드가 없으면(신호로 끝남) 실패(1)로 봅니다.
process.exit(status ?? 1);
