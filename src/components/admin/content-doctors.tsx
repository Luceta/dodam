"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import type { WeeklyScheduleStatus } from "@/lib/content/types"
import { mediaFolders } from "@/lib/media-folder"
import { cn } from "@/lib/utils"

import { saveDoctors } from "./content-actions"
import {
  rawButtonDisabled,
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader, PersonRow } from "./content-shared"
import { clinicRooms, type AdminDoctor, type Workday } from "./content-types"
import { PersonRemoveButton } from "./person-remove"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"
import {
  applyCreatedIds,
  cycleDoctorDay,
  doctorHeading,
  focusAfterPersonRemove,
  isNewPerson,
  newDoctor,
  removePerson,
  renamePerson,
  replacePhoto,
  setDoctorFields,
  staffPhotoAlt,
  toDoctorSaveInput,
  vacantRooms,
} from "./staff-edit"

// 2차 어드민 의료진 관리(PRD 17-1 의료진 관리, 어드민 와이어프레임 버전 8 #doctors).
// 원장마다 사진 + "사진 바꾸기", 이름, 진료 요일 월~토 버튼. 역서·직함·한 줄 약력·순서는 편집 칸이 없다(와이어프레임에 없음).
// 요일 버튼은 누를 때마다 진료 → 오전만 → 휴진으로 바뀐다(Task 024-3). 상태는 색과 함께 글자로도 적는다.
// 이름 고치기, 오른쪽 위 × 로 지우기, "+ 원장 추가"를 둔다(사용자 결정 2026-11-14: 퇴사·교체 대비, 지우기는 완전 삭제).
// 진료실은 1·2·3 고정이다. 기존 원장의 진료실은 바꾸지 않고, 새 원장은 비어 있는 진료실을 골라 진료실·한 줄 약력을 적는다.
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveDoctors 로 한 번에 저장한다(서버가 넘긴 값이 처음 값).
const statusView: Record<
  WeeklyScheduleStatus,
  { label: string; className: string }
> = {
  open: {
    label: "진료",
    className: "border-primary bg-primary text-primary-foreground",
  },
  morningOnly: {
    label: "오전만",
    className: "border-brand-accent-text bg-brand-accent-soft text-foreground",
  },
  closed: {
    label: "휴진",
    className: "border-input bg-card text-muted-foreground",
  },
}

function AdminContentDoctors({
  doctors: initialDoctors,
}: {
  doctors: readonly AdminDoctor[]
}) {
  const [doctors, setDoctors] = useState(initialDoctors)
  // × 로 뺀 기존 원장 id. 저장할 때 서버에 보내 이것만 지운다(다른 관리자가 그 사이 추가한 원장은 지우지 않는다)
  const deletedIds = useRef(new Set<number>())
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange(mediaFolders.doctors, (id, media) => {
    setDoctors((current) => replacePhoto(current, id, media))
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const removeButtons = useRef(new Map<number, HTMLButtonElement>())
  const focusLater = usePendingFocus(busy)
  // 새 원장의 임시 id(-1, -2, …). 저장하면 서버가 만든 id 로 바뀐다
  const nextNewId = useRef(0)
  const vacant = vacantRooms(doctors)

  function edit(change: (current: readonly AdminDoctor[]) => AdminDoctor[]) {
    setDoctors(change)
    reset()
  }

  function cycleDay(id: number, day: Workday) {
    edit((current) => cycleDoctorDay(current, id, day))
  }

  function addDoctor() {
    nextNewId.current -= 1
    const id = nextNewId.current
    edit((current) => [...current, newDoctor(id, vacant[0] ?? null)])
    // 새 줄을 화면에 보이게 하고 이름 칸에 포커스를 둔다
    focusLater(() => {
      const input = document.getElementById(fieldId(id, "name"))
      input?.scrollIntoView({ block: "nearest" })
      input?.focus({ preventScroll: true })
    })
  }

  function removeDoctor(id: number) {
    const target = focusAfterPersonRemove(doctors, id)
    if (!isNewPerson({ id })) deletedIds.current.add(id)
    edit((current) => removePerson(current, id))
    focusLater(
      target.kind === "person"
        ? () => removeButtons.current.get(target.id)?.focus()
        : () => addButton.current?.focus(),
    )
  }

  function save() {
    const input = toDoctorSaveInput(doctors)
    const deleted = [...deletedIds.current]
    runSave(() => saveDoctors(input, deleted), {
      onSuccess: ({ createdIds }) => {
        deleted.forEach((id) => deletedIds.current.delete(id))
        setDoctors((current) => applyCreatedIds(current, createdIds))
      },
      onSettled: () => {
        focusLater(() => saveButton.current?.focus())
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="의료진"
        actions={
          <>
            {/* 진료실 1·2·3이 모두 차 있으면 누를 수 없다. 원장이 바뀌면 이름·사진을 고치거나, 지운 뒤 추가한다 */}
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={busy || vacant.length === 0}
              title={
                vacant.length === 0
                  ? "진료실 1·2·3에 모두 원장이 있습니다"
                  : undefined
              }
              onClick={addDoctor}
            >
              + 원장 추가
            </Button>
            {/* 저장 상태는 저장 버튼 바로 앞(자주 묻는 질문 화면과 같은 자리) */}
            <SaveStatus
              saving={saving}
              state={saveState}
              label="의료진 저장 결과"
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
        <ul className="flex flex-col">
          {doctors.map((doctor) => {
            const heading = doctorHeading(doctor)
            const headingId = `doctor-${doctor.id}-name`
            const daysId = `doctor-${doctor.id}-days`
            const isNew = isNewPerson(doctor)
            return (
              <PersonRow
                key={doctor.id}
                headingId={headingId}
                displayName={heading}
                photo={doctor.photo}
                photoControl={
                  <PhotoChangeButton
                    displayName={heading}
                    label={doctor.photoMediaId ? "사진 바꾸기" : "사진 고르기"}
                    disabled={busy}
                    uploading={photos.isUploading(doctor.id)}
                    error={photos.errorOf(doctor.id)}
                    onPick={(file) =>
                      photos.change(
                        doctor.id,
                        file,
                        staffPhotoAlt(doctor.name, doctor.title),
                      )
                    }
                  />
                }
                removeControl={
                  <PersonRemoveButton
                    displayName={heading}
                    isNew={isNew}
                    disabled={busy}
                    registerRef={(element) => {
                      if (element) removeButtons.current.set(doctor.id, element)
                      return () => {
                        removeButtons.current.delete(doctor.id)
                      }
                    }}
                    onRemove={() => removeDoctor(doctor.id)}
                  />
                }
              >
                <FormField
                  id={fieldId(doctor.id, "name")}
                  label="이름"
                  required
                >
                  <Input
                    id={fieldId(doctor.id, "name")}
                    value={doctor.name}
                    onChange={(event) =>
                      edit((current) =>
                        renamePerson(current, doctor.id, event.target.value),
                      )
                    }
                    readOnly={saving}
                    autoComplete="off"
                  />
                </FormField>
                {isNew ? (
                  <NewDoctorFields
                    doctor={doctor}
                    rooms={clinicRooms.filter(
                      (room) =>
                        room === doctor.roomNumber || vacant.includes(room),
                    )}
                    saving={saving}
                    onChange={(fields) =>
                      edit((current) =>
                        setDoctorFields(current, doctor.id, fields),
                      )
                    }
                  />
                ) : null}
                <div className="flex flex-col gap-2">
                  <p
                    id={daysId}
                    className="text-label font-medium text-muted-foreground"
                  >
                    진료 요일
                  </p>
                  {/* 360px 에서는 3칸 두 줄, 넓어지면 한 줄 */}
                  <div
                    role="group"
                    aria-labelledby={`${headingId} ${daysId}`}
                    className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
                  >
                    {doctor.days.map(({ day, label, status }) => {
                      const view = statusView[status]
                      return (
                        <button
                          key={day}
                          type="button"
                          // 읽어 주는 이름에 지금 상태를 넣는다(예: "월 오전만"). 누르면 다음 상태로 바뀐다
                          aria-label={`${label} ${view.label}`}
                          disabled={busy}
                          onClick={() => cycleDay(doctor.id, day)}
                          className={cn(
                            "flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-1 sm:min-w-16",
                            view.className,
                            rawButtonDisabled,
                          )}
                        >
                          <span className="text-body font-bold">{label}</span>
                          <span className="text-caption">{view.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </PersonRow>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

/** 원장별 입력 칸 id. 새 원장은 음수 id 라 "doctor-new1-name"처럼 적는다 */
function fieldId(id: number, field: "name" | "room" | "summary"): string {
  return `doctor-${id < 0 ? `new${-id}` : id}-${field}`
}

// 새 원장만: 진료실(비어 있는 진료실 중 하나)과 한 줄 약력(홈·의료진 카드에 보인다)
function NewDoctorFields({
  doctor,
  rooms,
  saving,
  onChange,
}: {
  doctor: AdminDoctor
  /** 고를 수 있는 진료실: 비어 있는 진료실 + 지금 고른 진료실 */
  rooms: readonly number[]
  saving: boolean
  onChange: (fields: { roomNumber?: number; summary?: string }) => void
}) {
  const roomName = fieldId(doctor.id, "room")
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-medium text-foreground">
          진료실
          <span aria-hidden className="ml-1 text-brand-accent-text">
            *
          </span>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {rooms.map((room) => (
            <label
              key={room}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-body text-foreground"
            >
              <input
                type="radio"
                name={roomName}
                value={room}
                checked={doctor.roomNumber === room}
                disabled={saving}
                onChange={() => onChange({ roomNumber: room })}
                className="size-5 accent-primary"
              />
              {room}진료실
            </label>
          ))}
        </div>
      </fieldset>
      <FormField
        id={fieldId(doctor.id, "summary")}
        label="한 줄 약력"
        required
        hint="홈과 의료진 카드에 보입니다. 예: ○○대학교 의과대학 졸업 · ○○병원 전문의 취득"
      >
        <Input
          id={fieldId(doctor.id, "summary")}
          value={doctor.summary}
          onChange={(event) => onChange({ summary: event.target.value })}
          readOnly={saving}
          autoComplete="off"
          aria-describedby={`${fieldId(doctor.id, "summary")}-hint`}
        />
      </FormField>
    </>
  )
}

export { AdminContentDoctors }
