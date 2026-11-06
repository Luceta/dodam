// 디자인 시스템 사양(docs/design-system/tokens.json)과 실제 테마(tokens.css, globals.css 가 불러옴)가 어긋나지 않는지 검사한다.
// - tokens.json 색 토큰의 css 목록에 있는 변수는 :root 에서 oklch, 다크 미디어 쿼리에서 dark.oklch 값이어야 한다
// - :root 의 색 변수는 전부 어떤 토큰엔가 연결돼 있어야 한다 (팔레트 밖 색 금지)
import { readFileSync } from "node:fs";

const tokens = JSON.parse(
  readFileSync(
    new URL("../docs/design-system/tokens.json", import.meta.url),
    "utf8",
  ),
);
const css = readFileSync(
  new URL("../src/app/(frontend)/tokens.css", import.meta.url),
  "utf8",
);

// 블록 본문에서 `--이름: 값;` 을 뽑는다. 주석은 먼저 지운다
function readBlock(label, pattern) {
  const match = css.match(pattern);
  if (!match) throw new Error(`tokens.css 에 ${label} 블록이 없습니다.`);
  const body = match[1].replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
}

// 라이트는 최상위 :root, 다크는 기기 설정을 따르는 미디어 쿼리 안의 :root
const blocks = {
  ":root": readBlock(":root", /^:root \{\n([\s\S]*?)^\}/m),
  dark: readBlock(
    "@media (prefers-color-scheme: dark)",
    /^@media \(prefers-color-scheme: dark\) \{\n {2}:root \{\n([\s\S]*?)^ {2}\}/m,
  ),
};
// 색이 아닌 변수
const nonColor = new Set(["--radius"]);

const errors = [];
const covered = new Set();

for (const token of tokens.color.tokens) {
  if (!token.css) continue; // status-* 같은 별칭은 css 변수가 없다
  if (!token.dark) {
    errors.push(`tokens.json ${token.name}: dark 값이 없습니다`);
    continue;
  }
  const expected = { ":root": token.oklch, dark: token.dark.oklch };
  for (const name of token.css.split(",").map((s) => s.trim())) {
    covered.add(name);
    for (const [selector, values] of Object.entries(blocks)) {
      if (values[name] !== expected[selector]) {
        errors.push(
          `${selector} ${name}: ${values[name] ?? "(없음)"} ≠ ${token.name} ${expected[selector]}`,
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
console.log(`토큰 일치: 변수 ${covered.size}개, 라이트 · 다크 확인`);
