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
import { PersonRemoveButton } from "./person-remove"
import {
  PhotoChangeButton,
  PhotoChangeCover,
  usePhotoChange,
} from "./photo-change"
import {
  addProgram,
  findProgramProblem,
  focusAfterProgramRemove,
  markProgramsSaved,
  programDisplayName,
  programHeading,
  programPhotoAlt,
  removeProgram,
  replaceProgramPhoto,
  toProgramSaveInput,
  updateProgram,
  type ProgramField,
} from "./program-edit"

// 2차 어드민 치료 프로그램 관리(사용자 요청 2026-11-15: 사진과 내용을 어드민에서 바꾸기, PRD 17-1 치료 프로그램 관리).
// 프로그램마다 왼쪽에 공개 화면과 같은 4:3 사진 + "사진 바꾸기", 오른쪽에 이름·설명·"이런 분께" 칸.
// 프로그램 추가·삭제(사용자 승인 2026-12-23): 위쪽 "+ 프로그램 추가"는 맨 아래에 빈 새 프로그램을 붙이고 이름 칸에 포커스를 둔다.
// 순서 바꾸기는 두지 않는다. 번호(01~)는 목록 자리에서 다시 매긴다. 화면 모양은 의료진·내부시설 화면과 같은 틀이다.
// - 사진은 고르면 바로 media 로 올려 미리 보기를 바꾸고(photo-change.tsx), 공개 화면에는 "저장"을 눌러야 나간다.
//   새 프로그램은 사진 자리가 점선 칸이고, 누르면 곧바로 파일 고르기 창을 연다(역서 표지와 같은 PhotoChangeCover).
// - 프로그램 × 는 의료진·내부시설 × 와 같다(person-remove.tsx): 저장한 프로그램은 작은 확인 창을 띄운 뒤,
//   저장 전 새 프로그램은 확인 없이 목록에서 뺀다. 위쪽 "저장"을 눌러야 공개 화면에서도 빠진다(사진 media 문서는 남는다).
// - 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveTreatmentPrograms 로 한 번에 저장한다.
// - 사진·이름·설명이 빈 채로 저장하면 서버와 같은 검증 문구를 그 칸 아래에 보이고 그 칸으로 포커스를 옮긴다.
//   프로그램을 모두 지운 채 저장하면 서버가 "하나 이상" 문구로 거부해 위쪽에 보인다.

type Problem = {
  id: string
  field: ProgramField | "photo"
  message: string
}

const fieldId = (id: string, field: ProgramField | "photo") =>
  `program-${id}-${field}`

function AdminContentPrograms({
  programs: initialPrograms,
}: {
  programs: readonly AdminProgram[]
}) {
  const [programs, setPrograms] = useState(initialPrograms)
  const [problem, setProblem] = useState<Problem | null>(null)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  // 구분 값은 프로그램 id(문자열). 더하고 빼도 올리던 사진이 다른 프로그램에 붙지 않는다
  const photos = usePhotoChange<string>(mediaFolders.programs, (id, media) => {
    setPrograms((current) => replaceProgramPhoto(current, id, media))
    if (problem?.id === id && problem.field === "photo") setProblem(null)
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const removeButtons = useRef(new Map<string, HTMLButtonElement>())
  const focusLater = usePendingFocus(busy)
  // 새 프로그램의 임시 id 번호("new-1", …). 저장할 때 보내지 않는다
  const nextNewId = useRef(0)

  function edit(id: string, patch: Partial<Record<ProgramField, string>>) {
    setPrograms((current) => updateProgram(current, id, patch))
    if (problem?.id === id) setProblem(null)
    reset()
  }

  // 아래쪽 칸은 화면 밖에 있을 수 있어 보이게 스크롤한 뒤 포커스를 둔다
  function focusField(id: string, field: ProgramField | "photo") {
    const target = document.getElementById(fieldId(id, field))
    // 사진이면 감싼 칸 안의 사진 버튼("사진 바꾸기" 또는 점선 "사진 고르기" 칸)으로 옮긴다
    const element = field === "photo" ? target?.querySelector("button") : target
    element?.scrollIntoView({ block: "nearest" })
    element?.focus({ preventScroll: true })
  }

  function add() {
    nextNewId.current += 1
    const id = `new-${nextNewId.current}`
    setPrograms((current) => addProgram(current, id))
    reset()
    focusLater(() => focusField(id, "name"))
  }

  function remove(id: string) {
    const target = focusAfterProgramRemove(programs, id)
    setPrograms((current) => removeProgram(current, id))
    if (problem?.id === id) setProblem(null)
    reset()
    focusLater(
      target.kind === "program"
        ? () => removeButtons.current.get(target.id)?.focus()
        : () => addButton.current?.focus(),
    )
  }

  function save() {
    const found = findProgramProblem(programs)
    setProblem(found)
    if (found) {
      reset()
      focusLater(() => focusField(found.id, found.field))
      return
    }
    const input = toProgramSaveInput(programs)
    runSave(() => saveTreatmentPrograms(input), {
      // 새 프로그램도 이제 저장된 프로그램으로 본다(다음 × 부터 확인 창을 띄운다)
      onSuccess: () => setPrograms((current) => markProgramsSaved(current)),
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
          <>
            {/* 의료진 "+ 원장 추가"·내부시설 "+ 시설 추가"와 같은 자리·모양. 새 프로그램은 목록 맨 아래에 붙는다 */}
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={busy}
              onClick={add}
            >
              + 프로그램 추가
            </Button>
            <SaveStatus
              saving={saving}
              state={saveState}
              label="치료 프로그램 저장 결과"
            />
          </>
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
        {programs.length === 0 ? (
          <p className="text-body text-muted-foreground">
            프로그램이 없습니다. 위쪽 &ldquo;+ 프로그램 추가&rdquo;로 만들어
            주세요.
          </p>
        ) : null}
        <ul className="flex flex-col">
          {programs.map((program, index) => {
            const { id } = program
            const heading = programHeading(program, index)
            const errorOf = (field: ProgramField | "photo") =>
              problem?.id === id && problem.field === field
                ? problem.message
                : undefined
            const fieldProps = (field: ProgramField) => {
              const inputId = fieldId(id, field)
              const error = errorOf(field)
              const hint = field === "target" ? `${inputId}-hint` : undefined
              return {
                id: inputId,
                name: inputId,
                value: program[field],
                readOnly: saving,
                "aria-invalid": error ? true : undefined,
                "aria-describedby":
                  [hint, error ? `${inputId}-error` : undefined]
                    .filter(Boolean)
                    .join(" ") || undefined,
              }
            }
            const photoError = photos.errorOf(id) ?? errorOf("photo") ?? null
            const pickPhoto = (file: File) =>
              photos.change(id, file, programPhotoAlt(program.name))
            return (
              <li
                key={id}
                className="border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
              >
                {/* relative: × 를 줄의 오른쪽 맨 위에 둔다(의료진 PersonRow 와 같은 자리) */}
                <div className="relative flex flex-wrap items-start gap-5">
                  {/* 공개 화면과 같은 4:3 사진. 좁은 화면에서는 사진이 위, 글 칸이 아래로 내려간다 */}
                  <div
                    id={fieldId(id, "photo")}
                    className="flex w-40 shrink-0 flex-col gap-2"
                  >
                    {program.isNew ? (
                      // 새 프로그램: 사진 자리 자체가 버튼(역서 표지와 같다). 고른 뒤에도 같은 버튼이라 포커스가 돌아온다
                      <PhotoChangeCover
                        displayName={heading}
                        label={
                          program.photoMediaId == null
                            ? "사진 고르기"
                            : "사진 바꾸기"
                        }
                        disabled={busy}
                        uploading={photos.isUploading(id)}
                        error={photoError}
                        onPick={pickPhoto}
                      >
                        {program.photo.src ? (
                          <Photo
                            image={program.photo}
                            sizes="160px"
                            className="aspect-4/3 w-full"
                          />
                        ) : (
                          <span className="flex aspect-4/3 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card text-label text-muted-foreground">
                            사진 없음
                          </span>
                        )}
                      </PhotoChangeCover>
                    ) : (
                      <>
                        <Photo
                          image={program.photo}
                          sizes="160px"
                          className="aspect-4/3 w-full"
                        />
                        <PhotoChangeButton
                          displayName={heading}
                          disabled={busy}
                          uploading={photos.isUploading(id)}
                          error={photoError}
                          onPick={pickPhoto}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-4">
                    {/* 넓은 화면에서는 제목 줄이 × 와 같은 높이라 오른쪽을 비워 겹치지 않게 한다 */}
                    <h2 className="pr-12 text-body-lg font-bold wrap-anywhere text-foreground">
                      {heading}
                    </h2>
                    <FormField
                      id={fieldId(id, "name")}
                      label="이름"
                      required
                      error={errorOf("name")}
                    >
                      <Input
                        {...fieldProps("name")}
                        autoComplete="off"
                        onChange={(event) =>
                          edit(id, { name: event.target.value })
                        }
                      />
                    </FormField>
                    <FormField
                      id={fieldId(id, "description")}
                      label="설명"
                      required
                      error={errorOf("description")}
                    >
                      <Textarea
                        {...fieldProps("description")}
                        onChange={(event) =>
                          edit(id, { description: event.target.value })
                        }
                      />
                    </FormField>
                    <FormField
                      id={fieldId(id, "target")}
                      label="이런 분께"
                      hint="비워 두면 홈페이지에 이 줄이 보이지 않습니다. 예: 우울증, 불안장애"
                    >
                      <Input
                        {...fieldProps("target")}
                        autoComplete="off"
                        onChange={(event) =>
                          edit(id, { target: event.target.value })
                        }
                      />
                    </FormField>
                  </div>
                  {/* × 의 누르는 영역(44px)을 제목 줄 글자 높이에 맞춰 위로 조금 올린다(PersonRow 와 같다) */}
                  <div className="absolute -top-2.5 right-0">
                    <PersonRemoveButton
                      displayName={heading}
                      title={`${programDisplayName(program) || heading}을 지울까요?`}
                      isNew={program.isNew}
                      disabled={busy}
                      registerRef={(element) => {
                        if (element) removeButtons.current.set(id, element)
                        return () => {
                          removeButtons.current.delete(id)
                        }
                      }}
                      onRemove={() => remove(id)}
                    />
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
