// Feature-Sliced Design(FSD) 가져오기 규칙을 ESLint의 no-restricted-imports로 만드는 파일입니다.
// 세 앱의 eslint.config.mjs가 fsdConfig(앱 폴더)를 불러, 폴더마다 "가져와도 되는 곳"을 검사합니다.
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

// 아래에서 위로 쌓이는 레이어 순서입니다. 앞쪽(아래)일수록 더 많은 곳에서 가져다 씁니다.
const LAYERS = ["shared", "entities", "features", "widgets", "_pages", "_app"];
// 안에 슬라이스(이름 붙은 하위 폴더)를 두는 레이어입니다. shared와 _app은 슬라이스가 없습니다.
const SLICED = ["entities", "features", "widgets", "_pages"];
// 화면 코드가 서버 코드를 바로 가져올 때 보여 줄 안내 문구입니다.
const SERVER_MESSAGE =
  "서버 코드(server, db)는 화면 조각에서 직접 가져오지 않습니다. _pages·_app이나 features의 api에서 읽어 props로 넘기세요.";

// ESLint 패턴 한 개(정규식 + 안내 문구)를 만드는 작은 도우미입니다.
const pattern = (regex, message) => ({ regex, message });

// 다른 레이어의 슬라이스는 공개 API(index.ts, index.server.ts)로만 가져오게 하는 패턴을 만듭니다.
function publicApi(layer) {
  // 엔티티는 교차 공개 API(@x/<소비자>)도 허용합니다.
  if (layer === "entities") {
    return pattern(
      // (?!…)는 "뒤에 이것이 오지 않을 때만"이라는 뜻입니다. index.server와 @x/<이름>이 아닌 깊은 경로를 막습니다.
      "^@/entities/[^/]+/(?!index\\.server$|@x/[^/]+$).+",
      "엔티티는 공개 API(@/entities/<이름>, /index.server, /@x/<소비자>)로만 가져옵니다.",
    );
  }
  return pattern(
    `^@/${layer}/[^/]+/(?!index\\.server$).+`,
    `${layer}는 공개 API(@/${layer}/<이름>, /index.server)로만 가져옵니다.`,
  );
}

// 레이어 하나(그리고 그 안의 슬라이스 하나)에 걸 규칙 묶음을 만듭니다.
function rulesFor(layer, slice, { allowServer }) {
  // 이 레이어보다 위에 있는 레이어 목록을 구합니다.
  const index = LAYERS.indexOf(layer);
  const upper = LAYERS.slice(index + 1);
  const patterns = [
    // 위 레이어를 가져오면 막습니다(위 → 아래 방향만 허용).
    ...upper.map((u) => pattern(`^@/${u}(/|$)`, `${layer}에서 위 레이어(${u})를 가져올 수 없습니다.`)),
    // 아래 레이어의 슬라이스를 가져올 때는 공개 API만 쓰게 합니다.
    ...SLICED.filter((l) => LAYERS.indexOf(l) < index).map(publicApi),
  ];
  // 슬라이스 안의 파일이라면 같은 레이어끼리의 규칙을 더합니다.
  if (slice) {
    // 엔티티끼리는 @x 교차 공개 API로만 서로를 봅니다.
    if (layer === "entities") {
      patterns.push(
        pattern(
          `^@/entities/(?!${slice}(/|$))[^/]+(/index\\.server)?$`,
          "다른 엔티티는 @x 공개 API(@/entities/<이름>/@x/<이 엔티티>)로만 가져옵니다.",
        ),
        pattern(`^@/entities/(?!${slice}(/|$))[^/]+/@x/(?!${slice}$)`, "@x는 그 이름의 엔티티에서만 가져옵니다."),
      );
      // 다른 레이어는 같은 레이어의 다른 슬라이스를 아예 가져오지 못합니다. 둘을 함께 쓰려면 위 레이어에서 조합합니다.
    } else {
      patterns.push(
        pattern(
          `^@/${layer}/(?!${slice}(/|$))`,
          `같은 레이어(${layer})의 다른 슬라이스를 가져올 수 없습니다. 위 레이어에서 조합하세요.`,
        ),
      );
    }
    // 자기 슬라이스를 @/ 별칭으로 돌아 들어오지 않고 상대 경로로 가져오게 합니다.
    patterns.push(pattern(`^@/${layer}/${slice}(/|$)`, "슬라이스 안에서는 상대 경로로 가져옵니다."));
    // ../../../처럼 세 번 이상 올라가면 슬라이스 밖으로 나간 것이므로 막습니다.
    patterns.push(pattern("^(\\.\\./){3,}", "슬라이스 밖으로 나가는 상대 경로는 쓰지 않습니다."));
  }
  // 서버 코드를 가져와도 되는 곳(_pages, _app, features의 api)이 아니면 server·db 가져오기를 막습니다.
  if (!allowServer) patterns.push(pattern("^@/(server|db)(/|$)", SERVER_MESSAGE));
  // ESLint flat config의 rules 모양으로 돌려줍니다.
  return { "no-restricted-imports": ["error", { patterns }] };
}

// 폴더 바로 아래의 하위 폴더 이름(=슬라이스 이름)을 읽습니다. 폴더가 없으면 빈 배열입니다.
function subdirs(dir) {
  return existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
    : [];
}

// 앱 하나의 FSD 규칙 블록 목록을 만듭니다. 파일 경로(glob)마다 다른 규칙이 걸립니다.
/** @param {string} appDir 앱 폴더 (import.meta.dirname) */
export function fsdConfig(appDir) {
  // 앱 소스 폴더(src)의 실제 경로입니다. 슬라이스 폴더를 읽을 때 씁니다.
  const src = path.join(appDir, "src");
  const blocks = [
    // shared·_app은 레이어 전체에 한 가지 규칙을 겁니다. src/app(Next.js 라우트 폴더)은 _app과 같게 봅니다.
    { files: ["src/shared/**"], rules: rulesFor("shared", null, { allowServer: false }) },
    { files: ["src/_app/**"], rules: rulesFor("_app", null, { allowServer: true }) },
    { files: ["src/app/**"], rules: rulesFor("_app", null, { allowServer: true }) },
  ];
  // 슬라이스가 있는 레이어는 슬라이스 폴더마다 규칙 블록을 따로 만듭니다(슬라이스 이름이 규칙에 들어가기 때문).
  for (const layer of SLICED) {
    for (const slice of subdirs(path.join(src, layer))) {
      const glob = `src/${layer}/${slice}/**`;
      // _pages(화면)는 서버 코드에서 데이터를 읽어도 됩니다.
      blocks.push({ files: [glob], rules: rulesFor(layer, slice, { allowServer: layer === "_pages" }) });
      // features는 api 폴더(서버 액션)만 서버 코드를 가져올 수 있게 따로 한 블록을 더 겹칩니다.
      if (layer === "features") {
        blocks.push({ files: [`src/features/${slice}/api/**`], rules: rulesFor(layer, slice, { allowServer: true }) });
      }
    }
  }
  // FSD 밖의 서버 코드(src/server, src/db, 스크립트)는 거꾸로 화면 레이어를 가져오지 못하게 합니다.
  blocks.push({
    files: ["src/server/**", "src/db/**", "scripts/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            pattern("^@/(features|widgets|_pages|_app|app)(/|$)", "서버 코드는 화면 레이어를 가져올 수 없습니다."),
            pattern(
              "^@/entities/[^/]+/(?!index\\.server$).+",
              "서버 코드는 엔티티 공개 API(@/entities/<이름>, /index.server)만 가져옵니다.",
            ),
            pattern("^@/shared/ui(/|$)", "서버 코드는 화면 컴포넌트를 가져올 수 없습니다."),
          ],
        },
      ],
    },
  });
  return blocks;
}
