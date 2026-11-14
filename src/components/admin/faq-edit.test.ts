// 자주 묻는 질문 목록 편집 순수 함수(faq-edit.ts)
import { describe, expect, it } from "vitest"

import {
  appendFaq,
  applySavedFaqs,
  findFaqProblem,
  focusAfterFaqRemove,
  removeFaq,
  toEditableFaqs,
  toFaqSaveInput,
  updateFaq,
} from "./faq-edit"

const start = () =>
  toEditableFaqs([
    { id: 3, question: "질문 가", answer: "답 가", isOpen: true },
    { id: 5, question: "질문 나", answer: "답 나", isOpen: false },
  ])

describe("toEditableFaqs / appendFaq / updateFaq / removeFaq", () => {
  it("있는 질문은 id 를 키로 쓰고 펼침 상태를 그대로 둔다", () => {
    expect(start().map((f) => [f.key, f.id, f.isOpen])).toEqual([
      ["3", 3, true],
      ["5", 5, false],
    ])
  })

  it("새 질문은 id 없이 펼친 채 끝에 붙는다", () => {
    const next = appendFaq(start(), "new-1")
    expect(next.at(-1)).toEqual({
      key: "new-1",
      question: "",
      answer: "",
      isOpen: true,
    })
  })

  it("고친 질문만 바뀌고 다른 질문은 같은 객체", () => {
    const list = start()
    const next = updateFaq(list, "5", { answer: "새 답", isOpen: true })
    expect(next[1]).toMatchObject({ answer: "새 답", isOpen: true, id: 5 })
    expect(next[0]).toBe(list[0])
  })

  it("삭제는 목록에서만 뺀다", () => {
    expect(removeFaq(start(), "3").map((f) => f.key)).toEqual(["5"])
  })
})

describe("focusAfterFaqRemove", () => {
  it("다음 질문 → 앞 질문 → 질문 추가 버튼", () => {
    const list = start()
    expect(focusAfterFaqRemove(list, "3")).toEqual({ kind: "faq", key: "5" })
    expect(focusAfterFaqRemove(list, "5")).toEqual({ kind: "faq", key: "3" })
    expect(focusAfterFaqRemove(removeFaq(list, "5"), "3")).toEqual({
      kind: "add",
    })
    expect(focusAfterFaqRemove(list, "없음")).toBeNull()
  })
})

describe("toFaqSaveInput / findFaqProblem", () => {
  it("새 질문은 id 를 보내지 않는다(서버가 새로 만든다)", () => {
    const list = updateFaq(appendFaq(start(), "new-1"), "new-1", {
      question: "새 질문",
      answer: "새 답",
    })
    expect(toFaqSaveInput(list)).toEqual([
      { id: 3, question: "질문 가", answer: "답 가" },
      { id: 5, question: "질문 나", answer: "답 나" },
      { question: "새 질문", answer: "새 답" },
    ])
    expect(findFaqProblem(list)).toBeNull()
  })

  it("빈 질문·답은 서버와 같은 문구로 그 질문과 칸을 짚는다", () => {
    expect(findFaqProblem(appendFaq(start(), "new-1"))).toEqual({
      key: "new-1",
      field: "question",
      message: "3번째 질문: 질문을 입력해 주세요.",
    })
    expect(findFaqProblem(updateFaq(start(), "5", { answer: "  " }))).toEqual({
      key: "5",
      field: "answer",
      message: "2번째 질문: 답을 입력해 주세요.",
    })
  })

  it("질문을 모두 지운 빈 목록도 저장할 수 있다", () => {
    expect(findFaqProblem([])).toBeNull()
    expect(toFaqSaveInput([])).toEqual([])
  })
})

describe("applySavedFaqs", () => {
  it("저장 뒤 새 질문에 id 가 붙어 다시 저장해도 또 만들지 않는다(키·펼침은 그대로)", () => {
    const list = updateFaq(appendFaq(start(), "new-1"), "new-1", {
      question: " 새 질문 ",
      answer: "새 답",
    })
    const next = applySavedFaqs(list, [
      { id: 3, question: "질문 가", answer: "답 가" },
      { id: 5, question: "질문 나", answer: "답 나" },
      { id: 9, question: "새 질문", answer: "새 답" },
    ])
    expect(next[2]).toEqual({
      key: "new-1",
      id: 9,
      question: "새 질문",
      answer: "새 답",
      isOpen: true,
    })
    expect(toFaqSaveInput(next).every((f) => f.id !== undefined)).toBe(true)
  })

  it("길이가 다르면 서버 목록으로 통째로 바꾼다", () => {
    expect(
      applySavedFaqs(start(), [{ id: 7, question: "q", answer: "a" }]),
    ).toEqual([{ key: "7", id: 7, question: "q", answer: "a", isOpen: false }])
  })
})
