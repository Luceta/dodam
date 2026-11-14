import { describe, expect, it } from "vitest"

import { richTextToPlain } from "./payload-source"
import { plainTextToLexical } from "./rich-text"

describe("plainTextToLexical", () => {
  it("빈 줄은 문단을, 줄바꿈은 줄바꿈 노드를 만든다", () => {
    const { root } = plainTextToLexical("첫 줄\n둘째 줄\n\n다음 문단")
    expect(root.children).toHaveLength(2)
    expect(root.children[0].children.map((node) => node.type)).toEqual([
      "text",
      "linebreak",
      "text",
    ])
  })

  it("평문으로 되돌리면 같은 글자가 나온다", () => {
    const text =
      "12월 초진 접수 안내\n접수일: 12/1(화) 오전 11시\n\n* 비밀글로 써 주세요"
    expect(richTextToPlain(plainTextToLexical(text))).toBe(text)
  })

  it("윈도우 줄바꿈과 여러 빈 줄을 같은 꼴로 맞춘다", () => {
    expect(richTextToPlain(plainTextToLexical("가\r\n나\r\n\r\n\r\n다"))).toBe(
      "가\n나\n\n다",
    )
  })

  it("글자가 없으면 문단을 만들지 않는다", () => {
    expect(plainTextToLexical(" \n \n").root.children).toEqual([])
  })
})
