import type { AdminFaq } from "./content-types"
import { parseFaqItems } from "./content-input"

// 자주 묻는 질문 화면(content-faq.tsx)의 목록 편집 순수 함수(Task 024-4). 화면 상태를 바꾸지 않고 새 배열을 돌려준다.

/** 화면에서 고치는 질문 하나. key 는 화면 안에서만 쓰는 값(있는 질문은 문서 id, 새 질문은 임시 키) */
export type EditableFaq = {
  key: string
  /** faqs 문서 id. 아직 저장하지 않은 새 질문이면 없음(saveFaqs 가 새로 만든다) */
  id?: number
  question: string
  answer: string
  isOpen: boolean
}

export type FaqField = "question" | "answer"

export function toEditableFaqs(faqs: readonly AdminFaq[]): EditableFaq[] {
  return faqs.map(({ id, question, answer, isOpen }) => ({
    key: String(id),
    id,
    question,
    answer,
    isOpen,
  }))
}

/** "+ 질문 추가": 빈 질문을 목록 끝에 펼친 채로 붙인다 */
export function appendFaq(
  faqs: readonly EditableFaq[],
  key: string,
): EditableFaq[] {
  return [...faqs, { key, question: "", answer: "", isOpen: true }]
}

export function updateFaq(
  faqs: readonly EditableFaq[],
  key: string,
  patch: Partial<Pick<EditableFaq, FaqField | "isOpen">>,
): EditableFaq[] {
  return faqs.map((faq) => (faq.key === key ? { ...faq, ...patch } : faq))
}

/** 목록에서 뺀다. 저장하면 DB 에서도 지워진다(확인 질문은 와이어프레임에 없어 두지 않는다) */
export function removeFaq(
  faqs: readonly EditableFaq[],
  key: string,
): EditableFaq[] {
  return faqs.filter((faq) => faq.key !== key)
}

/**
 * 질문을 뺀 뒤 포커스를 둘 곳. 삭제 버튼이 사라져 포커스가 흩어지지 않게 한다(내부시설 focusAfterRemove 와 같은 규칙).
 * 다음 질문 → 앞 질문 → "+ 질문 추가"
 */
export function focusAfterFaqRemove(
  faqs: readonly EditableFaq[],
  key: string,
): { kind: "faq"; key: string } | { kind: "add" } | null {
  const index = faqs.findIndex((faq) => faq.key === key)
  if (index === -1) return null
  const next = faqs[index + 1] ?? faqs[index - 1]
  return next ? { kind: "faq", key: next.key } : { kind: "add" }
}

/** 저장할 값(saveFaqs 입력). 목록 순서가 표시 순서다 */
export function toFaqSaveInput(
  faqs: readonly EditableFaq[],
): { id?: number; question: string; answer: string }[] {
  return faqs.map(({ id, question, answer }) =>
    id === undefined ? { question, answer } : { id, question, answer },
  )
}

/**
 * 저장 전 검사. 서버와 같은 검증(content-input.ts parseFaqItems)을 돌려 같은 문구를 쓰고,
 * 걸린 질문(목록에서 처음 걸린 것)과 칸을 알려 준다. 화면은 그 질문을 펼치고 그 칸으로 포커스를 옮긴다
 */
export function findFaqProblem(
  faqs: readonly EditableFaq[],
): { key: string; field: FaqField; message: string } | null {
  const parsed = parseFaqItems(toFaqSaveInput(faqs))
  if (parsed.ok) return null
  const target = faqs.find((faq) => !faq.question.trim() || !faq.answer.trim())
  // 빈 칸이 아닌 이유(읽지 못한 값 등)는 칸을 짚을 수 없어 서버 응답처럼 위쪽 문구로만 보여 준다
  if (!target) return null
  return {
    key: target.key,
    field: target.question.trim() ? "answer" : "question",
    message: parsed.message,
  }
}

/**
 * 저장이 끝난 뒤 서버가 돌려준 목록으로 화면 값을 맞춘다. 새 질문에 id 가 붙어, 바로 다시 저장해도 또 만들어지지 않는다.
 * 저장은 화면 목록 순서대로 하므로 같은 자리끼리 맞춘다(펼침 상태와 화면 키는 그대로 둔다).
 * 길이가 다르면(그 사이 다른 사람이 고친 경우 등) 서버 목록으로 통째로 바꾼다
 */
export function applySavedFaqs(
  faqs: readonly EditableFaq[],
  saved: readonly { id: number; question: string; answer: string }[],
): EditableFaq[] {
  if (saved.length !== faqs.length)
    return saved.map(({ id, question, answer }) => ({
      key: String(id),
      id,
      question,
      answer,
      isOpen: false,
    }))
  return faqs.map((faq, index) => ({ ...faq, ...saved[index] }))
}
