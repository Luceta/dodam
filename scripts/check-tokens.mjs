// 디자인 시스템 사양(docs/design-system/tokens.json)과 실제 테마(globals.css)가 어긋나지 않는지 검사한다.
// - tokens.json 색 토큰의 css 목록에 있는 변수는 :root 와 .dark 모두에서 그 토큰의 oklch 값이어야 한다
// - :root 의 색 변수는 전부 어떤 토큰엔가 연결돼 있어야 한다 (팔레트 밖 색 금지)
import { readFileSync } from "node:fs";

const tokens = JSON.parse(
  readFileSync(
    new URL("../docs/design-system/tokens.json", import.meta.url),
    "utf8",
  ),
);
const css = readFileSync(
  new URL("../src/app/(frontend)/globals.css", import.meta.url),
  "utf8",
);

// 블록 본문에서 `--이름: 값;` 을 뽑는다. 주석은 먼저 지운다
function readBlock(selector) {
  const match = css.match(
    new RegExp(`^${selector} \\{\\n([\\s\\S]*?)^\\}`, "m"),
  );
  if (!match) throw new Error(`globals.css 에 ${selector} 블록이 없습니다.`);
  const body = match[1].replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
}

const blocks = { ":root": readBlock(":root"), ".dark": readBlock("\\.dark") };
// 색이 아닌 변수와 브랜드 전용 변수(.dark 에 두지 않음)
const nonColor = new Set(["--radius"]);
const rootOnly = new Set([
  "--main-hover",
  "--brand-accent",
  "--brand-accent-text",
  "--brand-accent-soft",
]);

const errors = [];
const covered = new Set();

for (const token of tokens.color.tokens) {
  if (!token.css) continue; // status-* 같은 별칭은 css 변수가 없다
  for (const name of token.css.split(",").map((s) => s.trim())) {
    covered.add(name);
    for (const [selector, values] of Object.entries(blocks)) {
      if (selector === ".dark" && rootOnly.has(name)) continue;
      if (values[name] !== token.oklch) {
        errors.push(
          `${selector} ${name}: ${values[name] ?? "(없음)"} ≠ ${token.name} ${token.oklch}`,
        );
      }
    }
  }
}

for (const name of Object.keys(blocks[":root"])) {
  if (!nonColor.has(name) && !covered.has(name)) {
    errors.push(`:root ${name}: tokens.json 의 어떤 토큰에도 연결되지 않은 색`);
  }
}

if (errors.length > 0) {
  console.error(
    `토큰 불일치 ${errors.length}건\n` +
      errors.map((e) => `  - ${e}`).join("\n"),
  );
  process.exit(1);
}
console.log(`토큰 일치: 변수 ${covered.size}개, :root · .dark 확인`);
