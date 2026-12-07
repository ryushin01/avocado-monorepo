#!/usr/bin/env node
// 정적 데모 빌드 결과(out/)에 Cloudflare Pages가 읽는 _headers 파일을 쓰는 스크립트입니다.
// 사용법: write-headers.mjs <결과 폴더> [--wasm] [--img-src 주소…] [--no-cache 경로]
import { writeFileSync } from "node:fs";
import path from "node:path";

import { securityHeaders } from "../security-headers.mjs";

// 첫 인자는 결과 폴더, 나머지는 옵션입니다.
const [outDir, ...rest] = process.argv.slice(2);
// 폴더를 주지 않으면 엉뚱한 곳에 쓰지 않도록 바로 멈춥니다.
if (!outDir) throw new Error("결과 폴더를 주세요.");
// 외부 이미지 출처, 캐시하지 않을 파일, WebAssembly 허용 여부를 옵션에서 모읍니다.
const imgSrc = [];
const noCache = [];
let wasm = false;
// 옵션을 앞에서부터 하나씩 읽습니다.
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--wasm") wasm = true;
  // --img-src 뒤에 오는 값은 다음 옵션(--로 시작)이 나올 때까지 모두 이미지 출처로 받습니다.
  else if (rest[i] === "--img-src") while (rest[i + 1] && !rest[i + 1].startsWith("--")) imgSrc.push(rest[++i]);
  // --no-cache 바로 뒤의 경로 하나를 캐시하지 않을 파일로 받습니다.
  else if (rest[i] === "--no-cache") noCache.push(rest[++i]);
}

// "/*"는 모든 경로에 보안 헤더를 붙이라는 뜻입니다. 헤더 줄은 두 칸 들여 씁니다.
const lines = ["/*", ...securityHeaders({ imgSrc, wasm }).map(({ key, value }) => `  ${key}: ${value}`)];
// 해시가 붙은 빌드 파일은 내용이 바뀌면 이름도 바뀌므로 1년 동안 캐시합니다.
lines.push("", "/_next/static/*", "  Cache-Control: public, max-age=31536000, immutable");
// 서비스 워커처럼 늘 새로 받아야 하는 파일은 캐시하지 않게 합니다.
for (const file of noCache) lines.push("", file, "  Cache-Control: no-cache, no-store, must-revalidate");
// 줄들을 이어 파일로 쓰고, 마지막 줄바꿈을 붙입니다.
writeFileSync(path.join(outDir, "_headers"), `${lines.join("\n")}\n`);
console.log(`${path.join(outDir, "_headers")}를 썼습니다.`);
