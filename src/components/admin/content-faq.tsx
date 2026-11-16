"use client"

import { ChevronUp } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"

import { saveFaqs } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminFaq } from "./content-types"
import {
  appendFaq,
  applySavedFaqs,
  findFaqProblem,
  focusAfterFaqRemove,
  removeFaq,
  toEditableFaqs,
  toFaqSaveInput,
  updateFaq,
  type EditableFaq,
  type FaqField,
} from "./faq-edit"

// 2차 어드민 자주 묻는 질문 관리(어드민 와이어프레임 버전 8 #faq, PRD F035 제안).
// 위쪽 막대에 "+ 질문 추가"와 저장, 아래에 질문 목록. 처음에는 와이어프레임처럼 첫 질문만 질문·답 편집 칸이 펼쳐져 있고
// 나머지는 질문 한 줄 + "고치기" 버튼이다. 펼침·접힘은 질문마다 따로다(Task 024-4 에서 동작 연결).
// - 목록은 화면 상태로 들고 있다가 "저장"을 누르면 saveFaqs 로 통째로 저장한다. id 없는 질문은 서버가 새로 만든다.
//   저장이 끝나면 서버가 돌려준 목록으로 새 질문에 id 를 붙인다(바로 다시 저장해도 질문이 또 만들어지지 않게).
// - "삭제"는 목록에서만 뺀다(저장하면 DB 에서도 지워진다). 확인 질문은 와이어프레임에 없어 두지 않는다. 순서 변경은 만들지 않는다.
// - 질문·답이 빈 채로 저장하면 서버와 같은 검증 문구를 그 칸 아래에 보여 주고, 그 질문을 펼쳐 칸으로 포커스를 옮긴다.

type FaqProblem = { key: string; field: FaqField; message: string }

const fieldId = (key: string, field: FaqField) => `faq-${key}-${field}`

/** 접힌 줄·버튼 이름에 쓰는 질문 글. 아직 비어 있으면(새 질문) "새 질문" */
const questionText = (faq: EditableFaq) => faq.question.trim() || "새 질문"

function AdminContentFaq({ faqs: initialFaqs }: { faqs: readonly AdminFaq[] }) {
  const [faqs, setFaqs] = useState(() => toEditableFaqs(initialFaqs))
  // 삭제로 뺀 기존 질문 id(의료진 화면과 같다). 저장하지 않은 새 질문은 id 가 없어 담지 않는다
  const deletedIds = useRef(new Set<number>())
  const [problem, setProblem] = useState<FaqProblem | null>(null)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const focusLater = usePendingFocus(saving)
  const nextNewId = useRef(0)

  const saveButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const toggles = useRef(new Map<string, HTMLButtonElement>())

  const focusToggle = (key: string) => () => toggles.current.get(key)?.focus()
  const focusField = (key: string, field: FaqField) => () =>
    document.getElementById(fieldId(key, field))?.focus()

  function edit(key: string, patch: Partial<Record<FaqField, string>>) {
    setFaqs((current) => updateFaq(current, key, patch))
    if (problem?.key === key) setProblem(null)
    reset()
  }

  function toggle(faq: EditableFaq) {
    // 펼치면 "고치기" 자리가 편집 칸으로 바뀌므로 펼친 쪽의 "접기", 접으면 "고치기"로 포커스를 옮긴다
    setFaqs((current) => updateFaq(current, faq.key, { isOpen: !faq.isOpen }))
    focusLater(focusToggle(faq.key))
  }

  function add() {
    nextNewId.current += 1
    const key = `new-${nextNewId.current}`
    setFaqs((current) => appendFaq(current, key))
    reset()
    focusLater(focusField(key, "question"))
  }

  function remove(key: string) {
    const target = focusAfterFaqRemove(faqs, key)
    const removedId = faqs.find((faq) => faq.key === key)?.id
    if (removedId !== undefined) deletedIds.current.add(removedId)
    setFaqs((current) => removeFaq(current, key))
    if (problem?.key === key) setProblem(null)
    reset()
    if (target)
      focusLater(
        target.kind === "faq"
          ? focusToggle(target.key)
          : () => addButton.current?.focus(),
      )
  }

  function save() {
    const found = findFaqProblem(faqs)
    setProblem(found)
    if (found) {
      reset()
      setFaqs((current) => updateFaq(current, found.key, { isOpen: true }))
      focusLater(focusField(found.key, found.field))
      return
    }
    const input = toFaqSaveInput(faqs)
    const deleted = [...deletedIds.current]
    runSave(() => saveFaqs(input, deleted), {
      onSuccess: (result) => {
        deleted.forEach((id) => deletedIds.current.delete(id))
        setFaqs((current) => applySavedFaqs(current, result.faqs))
      },
      onSettled: () => {
        focusLater(() => saveButton.current?.focus())
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="자주 묻는 질문"
        actions={
          <>
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={saving}
              onClick={add}
            >
              + 질문 추가
            </Button>
            {/* 저장 상태는 저장 버튼 바로 앞(내부시설 화면과 같은 자리) */}
            <SaveStatus
              saving={saving}
              state={saveState}
              label="자주 묻는 질문 저장 결과"
            />
          </>
        }
        save={
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            disabled={saving}
            onClick={save}
          >
            저장
          </Button>
        }
      />
      <SaveFailure state={saveState} />
      <SiteCard>
        <ul className="flex flex-col">
          {faqs.map((faq) => {
            const editorId = `faq-${faq.key}-editor`
            const toggleRef = (element: HTMLButtonElement | null) => {
              if (element) toggles.current.set(faq.key, element)
              return () => {
                toggles.current.delete(faq.key)
              }
            }
            const errorOf = (field: FaqField) =>
              problem?.key === faq.key && problem.field === field
                ? problem.message
                : undefined
            const fieldProps = (field: FaqField) => {
              const error = errorOf(field)
              return {
                id: fieldId(faq.key, field),
                name: fieldId(faq.key, field),
                value: faq[field],
                readOnly: saving,
                "aria-invalid": error ? true : undefined,
                "aria-describedby": error
                  ? `${fieldId(faq.key, field)}-error`
                  : undefined,
              }
            }
            return faq.isOpen ? (
              <li
                key={faq.key}
                id={editorId}
                className="mb-2 flex flex-col gap-4 rounded-lg border border-input p-4"
              >
                <FormField
                  id={fieldId(faq.key, "question")}
                  label="질문"
                  error={errorOf("question")}
                >
                  <Input
                    {...fieldProps("question")}
                    autoComplete="off"
                    onChange={(event) =>
                      edit(faq.key, { question: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  id={fieldId(faq.key, "answer")}
                  label="답"
                  error={errorOf("answer")}
                >
                  <Textarea
                    {...fieldProps("answer")}
                    onChange={(event) =>
                      edit(faq.key, { answer: event.target.value })
                    }
                  />
                </FormField>
                <div className="flex justify-end gap-2">
                  {/* 펼친 편집 칸을 다시 접는 버튼. 와이어프레임에는 없고, 글자 대신 아이콘으로 둔다(사용자 결정 2026-11-14) */}
                  <Button
                    ref={toggleRef}
                    type="button"
                    variant="ghost"
                    className="size-11 px-0 text-muted-foreground"
                    aria-expanded
                    aria-controls={editorId}
                    aria-label={`${questionText(faq)} 접기`}
                    title="접기"
                    disabled={saving}
                    onClick={() => toggle(faq)}
                  >
                    <ChevronUp
                      aria-hidden
                      className="size-5"
                      strokeWidth={1.5}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 text-muted-foreground"
                    aria-label={`${questionText(faq)} 삭제`}
                    disabled={saving}
                    onClick={() => remove(faq.key)}
                  >
                    삭제
                  </Button>
                </div>
              </li>
            ) : (
              <li
                key={faq.key}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-3 last:border-b-0 last:pb-0"
              >
                <span className="min-w-0 flex-[1_1_12rem] text-body wrap-anywhere text-foreground">
                  {questionText(faq)}
                </span>
                <Button
                  ref={toggleRef}
                  type="button"
                  variant="outline"
                  aria-expanded={false}
                  aria-label={`${questionText(faq)} 고치기`}
                  disabled={saving}
                  onClick={() => toggle(faq)}
                >
                  고치기
                </Button>
              </li>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

export { AdminContentFaq }
