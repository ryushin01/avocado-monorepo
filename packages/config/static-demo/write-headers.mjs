#!/usr/bin/env node
// 정적 데모 빌드 결과 폴더에 Cloudflare Pages용 `_headers`를 쓴다. 값은 운영(next.config headers)과 같은 securityHeaders()에서 만든다.
// 사용: write-static-headers <결과 폴더> [--img-src http: https:] [--wasm] [--no-cache /sw.js]
import { writeFileSync } from "node:fs";
import path from "node:path";

import { securityHeaders } from "../security-headers.mjs";

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) throw new Error("결과 폴더를 주세요.");
const imgSrc = [];
const noCache = [];
let wasm = false;
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--wasm") wasm = true;
  else if (rest[i] === "--img-src") while (rest[i + 1] && !rest[i + 1].startsWith("--")) imgSrc.push(rest[++i]);
  else if (rest[i] === "--no-cache") noCache.push(rest[++i]);
}

const lines = ["/*", ...securityHeaders({ imgSrc, wasm }).map(({ key, value }) => `  ${key}: ${value}`)];
// 해시가 붙은 빌드 결과물은 오래 캐시한다.
lines.push("", "/_next/static/*", "  Cache-Control: public, max-age=31536000, immutable");
// 서비스 워커처럼 늘 새로 받아야 하는 파일
for (const file of noCache) lines.push("", file, "  Cache-Control: no-cache, no-store, must-revalidate");
writeFileSync(path.join(outDir, "_headers"), `${lines.join("\n")}\n`);
console.log(`${path.join(outDir, "_headers")}를 썼습니다.`);
