"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Textarea } from "@/components/site/input"

import { saveHomeHero } from "./content-actions"
import { parseHomeHero } from "./content-input"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminHomeHero } from "./content-types"

// 2차 어드민 홈 첫 화면 관리(사용자 요청 2026-12-15: 첫 화면 제목·설명을 어드민에서 바꾸기).
// 제목과 설명 칸 두 개. 제목은 줄을 바꾸면 공개 화면에서도 줄이 바뀐다(최대 3줄).
// 화면 모양은 치료 프로그램 화면과 같은 틀이다(위쪽 "저장", 실패하면 문구, 빈 칸이면 그 칸 아래 문구와 포커스).
// 저장 전 검사는 서버와 같은 parseHomeHero 를 쓴다. 버튼·사진은 이 화면에서 고치지 않는다(사진은 홈 배너).

type Field = "title" | "description"

const fieldId = (field: Field) => `home-hero-${field}`

function AdminContentHome({ hero }: { hero: AdminHomeHero }) {
  const [values, setValues] = useState(hero)
  const [problem, setProblem] = useState<{
    field: Field
    message: string
  } | null>(null)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(saving)

  function edit(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (problem?.field === field) setProblem(null)
    reset()
  }

  function save() {
    const parsed = parseHomeHero(values)
    if (!parsed.ok) {
      const field: Field = parsed.message.startsWith("설명")
        ? "description"
        : "title"
      setProblem({ field, message: parsed.message })
      reset()
      focusLater(() => document.getElementById(fieldId(field))?.focus())
      return
    }
    setProblem(null)
    runSave(() => saveHomeHero(parsed.value), {
      // 저장한 모양(공백·빈 줄을 지운 값)으로 칸을 맞춘다
      onSuccess: () => setValues(parsed.value),
      onSettled: () => focusLater(() => saveButton.current?.focus()),
    })
  }

  const fieldProps = (field: Field) => {
    const id = fieldId(field)
    const error = problem?.field === field ? problem.message : undefined
    const hint = field === "title" ? `${id}-hint` : undefined
    return {
      id,
      name: id,
      value: values[field],
      readOnly: saving,
      "aria-invalid": error ? true : undefined,
      "aria-describedby":
        [hint, error ? `${id}-error` : undefined].filter(Boolean).join(" ") ||
        undefined,
      onChange: (event: { target: { value: string } }) =>
        edit(field, event.target.value),
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="홈 첫 화면"
        actions={
          <SaveStatus
            saving={saving}
            state={saveState}
            label="홈 첫 화면 저장 결과"
          />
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
        <div className="flex flex-col gap-4">
          <FormField
            id={fieldId("title")}
            label="제목"
            required
            hint="줄을 바꾸면 홈페이지에서도 줄이 바뀝니다. 세 줄까지 쓸 수 있습니다."
            error={problem?.field === "title" ? problem.message : undefined}
          >
            <Textarea {...fieldProps("title")} className="min-h-24" />
          </FormField>
          <FormField
            id={fieldId("description")}
            label="설명"
            required
            error={
              problem?.field === "description" ? problem.message : undefined
            }
          >
            <Textarea {...fieldProps("description")} />
          </FormField>
        </div>
      </SiteCard>
    </div>
  )
}

export { AdminContentHome }
