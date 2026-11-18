"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"
import { Photo } from "@/components/site/photo"
import { mediaFolders } from "@/lib/media-folder"

import { saveTreatmentPrograms } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminProgram } from "./content-types"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"
import {
  findProgramProblem,
  programHeading,
  programPhotoAlt,
  replaceProgramPhoto,
  toProgramSaveInput,
  updateProgram,
  type ProgramField,
} from "./program-edit"

// 2차 어드민 치료 프로그램 관리(사용자 요청 2026-11-15: 사진과 내용을 어드민에서 바꾸기, PRD 17-1 치료 프로그램 관리).
// 프로그램마다 왼쪽에 공개 화면과 같은 4:3 사진 + "사진 바꾸기", 오른쪽에 이름·설명·"이런 분께" 칸.
// 번호(01~)와 순서는 고치지 않고, 프로그램을 더하거나 빼지 않는다. 화면 모양은 의료진·자주 묻는 질문 화면과 같은 틀이다.
// - 사진은 고르면 바로 media 로 올려 미리 보기를 바꾸고(photo-change.tsx), 공개 화면에는 "저장"을 눌러야 나간다.
// - 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveTreatmentPrograms 로 한 번에 저장한다.
// - 이름·설명이 빈 채로 저장하면 서버와 같은 검증 문구를 그 칸 아래에 보이고 그 칸으로 포커스를 옮긴다.

type Problem = {
  index: number
  field: ProgramField | "photo"
  message: string
}

const fieldId = (index: number, field: ProgramField | "photo") =>
  `program-${index + 1}-${field}`

function AdminContentPrograms({
  programs: initialPrograms,
}: {
  programs: readonly AdminProgram[]
}) {
  const [programs, setPrograms] = useState(initialPrograms)
  const [problem, setProblem] = useState<Problem | null>(null)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange(mediaFolders.programs, (index, media) => {
    setPrograms((current) => replaceProgramPhoto(current, index, media))
    if (problem?.index === index && problem.field === "photo") setProblem(null)
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(busy)

  function edit(index: number, patch: Partial<Record<ProgramField, string>>) {
    setPrograms((current) => updateProgram(current, index, patch))
    if (problem?.index === index) setProblem(null)
    reset()
  }

  function focusProblem({ index, field }: Problem) {
    const target = document.getElementById(fieldId(index, field))
    // 사진이면 감싼 칸 안의 "사진 바꾸기" 버튼으로 옮긴다
    const element = field === "photo" ? target?.querySelector("button") : target
    element?.scrollIntoView({ block: "nearest" })
    element?.focus({ preventScroll: true })
  }

  function save() {
    const found = findProgramProblem(programs)
    setProblem(found)
    if (found) {
      reset()
      focusLater(() => focusProblem(found))
      return
    }
    const input = toProgramSaveInput(programs)
    runSave(() => saveTreatmentPrograms(input), {
      onSettled: () => {
        focusLater(() => saveButton.current?.focus())
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="치료 프로그램"
        actions={
          <SaveStatus
            saving={saving}
            state={saveState}
            label="치료 프로그램 저장 결과"
          />
        }
        save={
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            disabled={busy}
            onClick={save}
          >
            저장
          </Button>
        }
      />
      <SaveFailure state={saveState} />
      <SiteCard>
        <ul className="flex flex-col">
          {programs.map((program, index) => {
            const heading = programHeading(program)
            const errorOf = (field: ProgramField | "photo") =>
              problem?.index === index && problem.field === field
                ? problem.message
                : undefined
            const fieldProps = (field: ProgramField) => {
              const id = fieldId(index, field)
              const error = errorOf(field)
              const hint = field === "target" ? `${id}-hint` : undefined
              return {
                id,
                name: id,
                value: program[field],
                readOnly: saving,
                "aria-invalid": error ? true : undefined,
                "aria-describedby":
                  [hint, error ? `${id}-error` : undefined]
                    .filter(Boolean)
                    .join(" ") || undefined,
              }
            }
            return (
              <li
                key={program.number}
                className="border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-start gap-5">
                  {/* 공개 화면과 같은 4:3 사진. 좁은 화면에서는 사진이 위, 글 칸이 아래로 내려간다 */}
                  <div
                    id={fieldId(index, "photo")}
                    className="flex w-40 shrink-0 flex-col gap-2"
                  >
                    <Photo
                      image={program.photo}
                      sizes="160px"
                      className="aspect-4/3 w-full"
                    />
                    <PhotoChangeButton
                      displayName={heading}
                      disabled={busy}
                      uploading={photos.isUploading(index)}
                      error={photos.errorOf(index) ?? errorOf("photo") ?? null}
                      onPick={(file) =>
                        photos.change(
                          index,
                          file,
                          programPhotoAlt(program.name),
                        )
                      }
                    />
                  </div>
                  <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-4">
                    <h2 className="text-body-lg font-bold wrap-anywhere text-foreground">
                      {heading}
                    </h2>
                    <FormField
                      id={fieldId(index, "name")}
                      label="이름"
                      required
                      error={errorOf("name")}
                    >
                      <Input
                        {...fieldProps("name")}
                        autoComplete="off"
                        onChange={(event) =>
                          edit(index, { name: event.target.value })
                        }
                      />
                    </FormField>
                    <FormField
                      id={fieldId(index, "description")}
                      label="설명"
                      required
                      error={errorOf("description")}
                    >
                      <Textarea
                        {...fieldProps("description")}
                        onChange={(event) =>
                          edit(index, { description: event.target.value })
                        }
                      />
                    </FormField>
                    <FormField
                      id={fieldId(index, "target")}
                      label="이런 분께"
                      hint="비워 두면 홈페이지에 이 줄이 보이지 않습니다. 예: 우울증, 불안장애"
                    >
                      <Input
                        {...fieldProps("target")}
                        autoComplete="off"
                        onChange={(event) =>
                          edit(index, { target: event.target.value })
                        }
                      />
                    </FormField>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

export { AdminContentPrograms }
