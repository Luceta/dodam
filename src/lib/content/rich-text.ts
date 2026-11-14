// 평문 → 서식 텍스트(Lexical). 관리자 화면의 "내용" 칸처럼 글자만 받는 입력을 notices.body 에 넣을 때 쓴다.
// 빈 줄로 나뉜 덩어리를 문단 하나로, 문단 안의 줄바꿈은 줄바꿈 노드로 둔다(시드 scripts/seed-content.ts 와 같은 규칙).
// 반대 방향은 payload-source.ts 의 richTextToPlain 이다. 둘을 왕복하면 같은 글자가 나온다(rich-text.test.ts).
export function plainTextToLexical(text: string) {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines.some((line) => line.trim() !== ""))
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      version: 1,
      direction: "ltr",
      children: paragraphs.map((lines) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        version: 1,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        children: lines.flatMap((line, index) => [
          ...(index > 0 ? [{ type: "linebreak", version: 1 }] : []),
          ...(line === ""
            ? []
            : [
                {
                  type: "text",
                  text: line,
                  format: 0,
                  style: "",
                  mode: "normal",
                  detail: 0,
                  version: 1,
                },
              ]),
        ]),
      })),
    },
  }
}
