// 커밋 때 스테이징된 파일에만 도는 검사(husky pre-commit → lint-staged).
// ESLint는 앱·패키지마다 설정(eslint.config.mjs)과 실행 파일이 따로 있어 루트에서는 돌릴 수 없다.
// 파일을 가장 가까운 ESLint 설정 폴더별로 묶어 그 폴더에서 실행하고, 설정이 없는 곳(pnpm lint도 보지 않는 곳)은 건너뛴다.
import { existsSync } from "node:fs";
import path from "node:path";

const root = import.meta.dirname;

/** 파일이 속한 ESLint 설정 폴더(저장소 루트 기준). 없으면 undefined */
function eslintDirOf(file) {
  for (let dir = path.dirname(file); dir.startsWith(root) && dir !== root; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, "eslint.config.mjs"))) return dir;
  }
  return undefined;
}

const quote = (file) => JSON.stringify(file);

function eslintCommands(files) {
  const groups = Map.groupBy(
    files.filter((file) => eslintDirOf(file)),
    (file) => eslintDirOf(file),
  );
  return [...groups].map(
    ([dir, group]) =>
      `pnpm --dir ${quote(dir)} exec eslint --fix --no-warn-ignored --max-warnings 0 ${group.map(quote).join(" ")}`,
  );
}

export default {
  "*.{ts,tsx,js,mjs,cjs}": (files) => [...eslintCommands(files), `prettier --write ${files.map(quote).join(" ")}`],
  "*.css": ["stylelint --fix --max-warnings 0", "prettier --write"],
  "*.{json,md,yml,yaml}": "prettier --write",
};
