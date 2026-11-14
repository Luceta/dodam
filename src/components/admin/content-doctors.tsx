"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import type { WeeklyScheduleStatus } from "@/lib/content/types"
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
import type { AdminDoctor, Workday } from "./content-types"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"
import {
  cycleDoctorDay,
  photoAltFor,
  replacePhoto,
  toDoctorSaveInput,
} from "./staff-edit"

// 2차 어드민 의료진 관리(PRD 17-1 의료진 관리, 어드민 와이어프레임 버전 8 #doctors).
// 원장 세 분 각각 사진 + "사진 바꾸기", 진료 요일 월~토 버튼. 역서·이름·직함·순서는 편집 칸이 없다(와이어프레임에 없음).
// 요일 버튼은 누를 때마다 진료 → 오전만 → 휴진으로 바뀐다(Task 024-3). 상태는 색과 함께 글자로도 적는다.
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveDoctors 로 세 분을 한 번에 저장한다(서버가 넘긴 값이 처음 값).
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
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange((id, media) => {
    setDoctors((current) => replacePhoto(current, id, media))
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(busy)

  function cycleDay(id: number, day: Workday) {
    setDoctors((current) => cycleDoctorDay(current, id, day))
    reset()
  }

  function save() {
    const input = toDoctorSaveInput(doctors)
    runSave(() => saveDoctors(input), {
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
          <SaveStatus
            saving={saving}
            state={saveState}
            label="의료진 저장 결과"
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
          {doctors.map((doctor) => {
            const headingId = `doctor-${doctor.id}-name`
            const daysId = `doctor-${doctor.id}-days`
            return (
              <PersonRow
                key={doctor.id}
                headingId={headingId}
                displayName={doctor.displayName}
                photo={doctor.photo}
                photoControl={
                  <PhotoChangeButton
                    displayName={doctor.displayName}
                    disabled={busy}
                    uploading={photos.isUploading(doctor.id)}
                    error={photos.errorOf(doctor.id)}
                    onPick={(file) =>
                      photos.change(
                        doctor.id,
                        file,
                        photoAltFor(doctor.photo, doctor.defaultPhotoAlt),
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

export { AdminContentDoctors }
