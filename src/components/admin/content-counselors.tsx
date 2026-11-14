"use client"

import { ChevronUp } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { Input } from "@/components/site/input"
import { cn } from "@/lib/utils"

import { saveCounselors } from "./content-actions"
import {
  rawButtonDisabled,
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader, PersonRow } from "./content-shared"
import type { AdminCounselor, CounselorCareerCategory } from "./content-types"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"
import {
  appendCareerLine,
  dropBlankCareerLines,
  focusAfterCareerRemove,
  photoAltFor,
  removeCareerLine,
  replacePhoto,
  setCareerLine,
  toCounselorSaveInput,
  toEditableCounselors,
  toggleCareerOpen,
  toggleCounselingDay,
  type EditableCareerGroup,
  type EditableCounselor,
} from "./staff-edit"

// 2차 어드민 상담진 관리(PRD 17-1 상담진 관리, 어드민 와이어프레임 버전 8 #counselors).
// 세 분 각각 사진 + "사진 바꾸기", 상담 요일 월~토 켜고 끄기 버튼, 약력 줄 편집(Task 024-3 에서 동작 연결).
// 약력은 공개 상담진 화면과 같은 구분(자격 / 경력)별 묶음으로 그린다(사용자 확정, 와이어프레임의 한 목록과 다른 점).
// 처음에는 와이어프레임처럼 첫 분만 약력이 펼쳐져 있고 나머지는 "약력 고치기" 버튼이다. 펼침·접힘은 분마다 따로다.
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveCounselors 로 세 분을 한 번에 저장한다(서버가 넘긴 값이 처음 값).
// 빈 약력 줄은 서버가 빼고 저장한다(content-input.ts). 이름·직함·순서는 편집 칸이 없다(와이어프레임에 없음).

/** 구분별 "+ 줄 추가" 버튼을 찾는 키 */
const groupKey = (id: number, category: CounselorCareerCategory) =>
  `${id}-${category}`

function AdminContentCounselors({
  counselors: initialCounselors,
}: {
  counselors: readonly AdminCounselor[]
}) {
  const [counselors, setCounselors] = useState(() =>
    toEditableCounselors(initialCounselors),
  )
  // "+ 줄 추가"로 만든 줄의 임시 키 번호
  const nextNewLine = useRef(0)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange((id, media) => {
    setCounselors((current) => replacePhoto(current, id, media))
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(busy)

  const careerToggles = useRef(new Map<string, HTMLButtonElement>())
  const lineInputs = useRef(new Map<string, HTMLInputElement>())
  const removeButtons = useRef(new Map<string, HTMLButtonElement>())
  const addButtons = useRef(new Map<string, HTMLButtonElement>())

  function edit(change: (current: EditableCounselor[]) => EditableCounselor[]) {
    setCounselors(change)
    reset()
  }

  function toggleCareers(id: number) {
    // 펼치면 "약력 고치기" 자리가 바뀌므로 펼친 쪽의 "접기", 접으면 "약력 고치기"로 포커스를 옮긴다
    setCounselors((current) => toggleCareerOpen(current, id))
    focusLater(() => careerToggles.current.get(String(id))?.focus())
  }

  function addLine(id: number, category: CounselorCareerCategory) {
    nextNewLine.current += 1
    const key = `new-${nextNewLine.current}`
    edit((current) => appendCareerLine(current, id, category, key))
    focusLater(() => lineInputs.current.get(key)?.focus())
  }

  function removeLine(
    id: number,
    category: CounselorCareerCategory,
    key: string,
  ) {
    const target = focusAfterCareerRemove(counselors, id, category, key)
    edit((current) => removeCareerLine(current, id, category, key))
    if (target)
      focusLater(
        target.kind === "line"
          ? () => removeButtons.current.get(target.key)?.focus()
          : () => addButtons.current.get(groupKey(id, category))?.focus(),
      )
  }

  function save() {
    const input = toCounselorSaveInput(counselors)
    runSave(() => saveCounselors(input), {
      onSuccess: () => setCounselors(dropBlankCareerLines),
      onSettled: () => {
        focusLater(() => saveButton.current?.focus())
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="상담진"
        actions={
          <SaveStatus
            saving={saving}
            state={saveState}
            label="상담진 저장 결과"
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
          {counselors.map((counselor) => {
            const headingId = `counselor-${counselor.id}-name`
            const daysId = `counselor-${counselor.id}-days`
            const careersId = `counselor-${counselor.id}-careers`
            // ref 콜백(React 19: 반환한 함수가 정리 함수다). 렌더 중에는 ref 를 읽지 않는다
            const toggleRef = (element: HTMLButtonElement | null) => {
              const key = String(counselor.id)
              if (element) careerToggles.current.set(key, element)
              return () => {
                careerToggles.current.delete(key)
              }
            }
            return (
              <PersonRow
                key={counselor.id}
                headingId={headingId}
                displayName={counselor.displayName}
                photo={counselor.photo}
                photoControl={
                  <PhotoChangeButton
                    displayName={counselor.displayName}
                    disabled={busy}
                    uploading={photos.isUploading(counselor.id)}
                    error={photos.errorOf(counselor.id)}
                    onPick={(file) =>
                      photos.change(
                        counselor.id,
                        file,
                        photoAltFor(counselor.photo, counselor.defaultPhotoAlt),
                      )
                    }
                  />
                }
              >
                <div className="flex flex-col gap-2">
                  <p
                    id={daysId}
                    className="text-label font-medium text-muted-foreground"
                  >
                    상담 요일
                  </p>
                  <div
                    role="group"
                    aria-labelledby={`${headingId} ${daysId}`}
                    className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
                  >
                    {counselor.days.map(({ day, label, isOn }) => (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={isOn}
                        disabled={busy}
                        onClick={() =>
                          edit((current) =>
                            toggleCounselingDay(current, counselor.id, day),
                          )
                        }
                        className={cn(
                          "flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-1 sm:min-w-16",
                          isOn
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card text-muted-foreground",
                          rawButtonDisabled,
                        )}
                      >
                        <span className="text-body font-bold">{label}</span>
                        {/* 켜짐·꺼짐을 색만으로 구분하지 않게 글자도 둔다. 낭독기에는 aria-pressed 로 읽힌다 */}
                        <span aria-hidden className="text-caption">
                          {isOn ? "상담" : "–"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                {counselor.isCareerOpen ? (
                  <div id={careersId} className="flex flex-col gap-4">
                    {/* 펼친 약력을 다시 접는 버튼. 와이어프레임에는 없고, 글자 대신 아이콘으로 둔다(사용자 결정 2026-11-14) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-label font-medium text-muted-foreground">
                        약력
                      </h3>
                      <Button
                        ref={toggleRef}
                        type="button"
                        variant="ghost"
                        className="size-11 px-0 text-muted-foreground"
                        aria-expanded
                        aria-controls={careersId}
                        aria-label={`${counselor.displayName} 약력 접기`}
                        title="접기"
                        disabled={busy}
                        onClick={() => toggleCareers(counselor.id)}
                      >
                        <ChevronUp
                          aria-hidden
                          className="size-5"
                          strokeWidth={1.5}
                        />
                      </Button>
                    </div>
                    {counselor.careerGroups.map((group) => (
                      <CareerGroupEditor
                        key={group.category}
                        counselorId={counselor.id}
                        group={group}
                        busy={busy}
                        saving={saving}
                        lineInputRef={(key) => (element) => {
                          if (element) lineInputs.current.set(key, element)
                          return () => {
                            lineInputs.current.delete(key)
                          }
                        }}
                        removeButtonRef={(key) => (element) => {
                          if (element) removeButtons.current.set(key, element)
                          return () => {
                            removeButtons.current.delete(key)
                          }
                        }}
                        addButtonRef={(element) => {
                          const key = groupKey(counselor.id, group.category)
                          if (element) addButtons.current.set(key, element)
                          return () => {
                            addButtons.current.delete(key)
                          }
                        }}
                        onChangeLine={(key, content) =>
                          edit((current) =>
                            setCareerLine(
                              current,
                              counselor.id,
                              group.category,
                              key,
                              content,
                            ),
                          )
                        }
                        onRemoveLine={(key) =>
                          removeLine(counselor.id, group.category, key)
                        }
                        onAddLine={() => addLine(counselor.id, group.category)}
                      />
                    ))}
                  </div>
                ) : (
                  <div>
                    <Button
                      ref={toggleRef}
                      type="button"
                      variant="outline"
                      aria-expanded={false}
                      aria-label={`${counselor.displayName} 약력 고치기`}
                      disabled={busy}
                      onClick={() => toggleCareers(counselor.id)}
                    >
                      약력 고치기
                    </Button>
                  </div>
                )}
              </PersonRow>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

// 구분 하나: 구분 이름 아래에 줄마다 입력칸 + 삭제(×), 끝에 "+ 줄 추가"
function CareerGroupEditor({
  counselorId,
  group,
  busy,
  saving,
  lineInputRef,
  removeButtonRef,
  addButtonRef,
  onChangeLine,
  onRemoveLine,
  onAddLine,
}: {
  counselorId: number
  group: EditableCareerGroup
  busy: boolean
  /** 저장 중에는 저장한 값과 화면이 어긋나지 않게 글자도 고칠 수 없게 둔다 */
  saving: boolean
  lineInputRef: (
    key: string,
  ) => (element: HTMLInputElement | null) => () => void
  removeButtonRef: (
    key: string,
  ) => (element: HTMLButtonElement | null) => () => void
  addButtonRef: (element: HTMLButtonElement | null) => () => void
  onChangeLine: (key: string, content: string) => void
  onRemoveLine: (key: string) => void
  onAddLine: () => void
}) {
  const groupId = `counselor-${counselorId}-${group.category}`
  return (
    <section aria-labelledby={groupId} className="flex flex-col gap-2">
      <h4 id={groupId} className="text-body font-bold text-foreground">
        {group.label}
      </h4>
      <ul className="flex flex-col gap-2">
        {group.lines.map((line, index) => (
          <li
            key={line.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
          >
            <Input
              ref={lineInputRef(line.key)}
              name={`${groupId}-${line.key}`}
              value={line.content}
              onChange={(event) => onChangeLine(line.key, event.target.value)}
              readOnly={saving}
              aria-label={`${group.label} ${index + 1}번째 줄`}
              autoComplete="off"
            />
            <Button
              ref={removeButtonRef(line.key)}
              type="button"
              variant="outline"
              className="size-11 px-0"
              aria-label={`${group.label} ${index + 1}번째 줄 삭제`}
              disabled={busy}
              onClick={() => onRemoveLine(line.key)}
            >
              <span aria-hidden className="text-body leading-none">
                ×
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <Button
          ref={addButtonRef}
          type="button"
          variant="ghost"
          className="px-2 text-muted-foreground"
          aria-label={`${group.label} 줄 추가`}
          disabled={busy}
          onClick={onAddLine}
        >
          + 줄 추가
        </Button>
      </div>
    </section>
  )
}

export { AdminContentCounselors }
