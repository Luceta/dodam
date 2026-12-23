"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { ButtonSpinner } from "@/components/site/loading-spinner"
import { Photo } from "@/components/site/photo"
import { mediaFolders } from "@/lib/media-folder"

import { saveFacilityGallery } from "./content-actions"
import {
  rawButtonDisabled,
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import {
  FACILITY_CAPTION_MAX,
  FACILITY_NAME_MAX,
  type AdminFacilityZone,
} from "./content-types"
import {
  addFacilityZone,
  appendFacilityPhoto,
  checkFacilityZones,
  facilityPhotoAlt,
  focusAfterRemove,
  focusAfterZoneRemove,
  markFacilityZonesSaved,
  removeFacilityPhoto,
  removeFacilityZone,
  renameFacilityZone,
  setFacilityPhotoCaption,
  toFacilityGalleryZones,
} from "./facility-gallery-edit"
import { PersonRemoveButton } from "./person-remove"
import { PickerStatus, useFilePicker, usePhotoChange } from "./photo-change"
import { RemoveButton } from "./remove-button"

// 2차 어드민 내부시설 관리(PRD F026, 어드민 와이어프레임 버전 8 #facilities).
// 시설마다 이름 칸·사진 장수·오른쪽 끝 × 지우기, 사진별 캡션 칸·삭제(×), 점선 "+ 추가" 칸을 그린다(Task 024-2 에서 동작 연결).
// 시설 추가·삭제·이름 고치기(사용자 승인 2026-12-23): 위쪽 "+ 시설 추가"는 맨 아래에 이름이 빈 새 시설을 붙이고 이름 칸에 포커스를 둔다.
// 순서 바꾸기는 두지 않는다(사용자 결정). 이름 칸은 의료진 이름 칸처럼 늘 입력 칸으로 둔다.
// - 목록은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveFacilityGallery 로 통째로 저장한다(서버가 넘긴 값이 처음 값).
// - 시설 × 는 의료진 × 와 같다(person-remove.tsx): 저장한 시설은 작은 확인 창을 띄운 뒤, 저장 전 새 시설은 확인 없이 목록에서 뺀다.
//   그 시설의 사진 줄도 함께 빠지고 위쪽 "저장"을 눌러야 공개 화면에 반영된다(사진 media 문서는 남는다).
// - 이름은 저장할 때 검사한다(빈 이름·20자 넘음·같은 이름). 문제가 있으면 저장하지 않고 그 칸 아래에 알리고 포커스를 옮긴다.
// - "+ 추가"는 작은 창 없이 곧바로 파일 고르기 창을 연다(사용자 승인 2026-12-23). 고르면 사진을 media 로 바로 올리고
//   그 시설 사진 목록 끝에 빈 캡션으로 붙인 뒤 새 사진의 캡션 칸에 포커스를 둔다. 한 번에 한 장씩.
//   올리는 동안 그 칸에 스피너, 실패하면 칸 아래에 오류 문구(photo-change.tsx 의 고르기·올리기를 같이 쓴다).
//   사진 설명 글(alt)은 "{시설 이름} 사진"으로 올린다(facilityPhotoAlt). 올린 사진은 "저장"을 눌러야 공개 화면에 나간다.
// - 캡션은 모든 사진 아래의 작은 칸에서 바로 고친다. 비워도 저장된다(공개 화면은 캡션이 있을 때만 보여 준다).
// - 사진 ×는 목록에서만 뺀다. media 문서는 지우지 않는다(다른 곳에서 쓸 수 있고 지우면 되돌릴 수 없다). 확인 질문은 와이어프레임에 없어 두지 않는다.
// - 저장하지 않고 떠날 때의 경고는 범위 밖(Task 024-2 notes).
const ZONE_REMOVE_DESCRIPTION =
  '이 시설의 사진도 함께 빠집니다. 위쪽 "저장"을 누르면 홈페이지에도 반영됩니다.'

const zoneNameId = (zoneId: string) => `facility-zone-${zoneId}-name`
const captionId = (photoId: string) => `facility-photo-${photoId}-caption`
/** 이름이 빈 새 시설을 버튼·창 이름에서 부르는 말 */
const zoneDisplayName = (name: string) => name.trim() || "새 시설"

function AdminContentFacilities({
  zones: initialZones,
}: {
  zones: readonly AdminFacilityZone[]
}) {
  const [zones, setZones] = useState(initialZones)
  // 시설 이름 칸 오류(시설 id → 문구). 저장을 누를 때 채우고, 그 칸을 고치면 지운다
  const [nameErrors, setNameErrors] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  )
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  // 화면 안 새 사진의 임시 id 번호("new-1", …). 저장할 때 보내지 않는다
  const nextNewId = useRef(0)
  // 올리기가 끝나면 포커스를 옮길 새 사진 id(아래 effect 가 옮기고 비운다)
  const newCaptionFocus = useRef<string | null>(null)
  // 고른 사진을 bucket 의 facilities 폴더에 올린다(시설 이름과 상관없이, media-folder.ts). 구분 값은 시설 id
  const photoAdd = usePhotoChange<string>(
    mediaFolders.facilities,
    (zoneId, media) => {
      nextNewId.current += 1
      const id = `new-${nextNewId.current}`
      setZones((current) =>
        appendFacilityPhoto(current, zoneId, {
          id,
          mediaId: media.id,
          photo: media.image,
          caption: "",
        }),
      )
      reset()
      newCaptionFocus.current = id
    },
  )
  const busy = photoAdd.uploading || saving

  // 올리기가 끝나면 새 사진의 캡션 칸으로 포커스를 옮긴다(캡션은 비워도 된다).
  // "+ 추가" 칸(자식)의 effect 가 포커스를 버튼으로 돌려놓은 뒤에 이 effect 가 돌아 캡션 칸이 이긴다
  useEffect(() => {
    const id = newCaptionFocus.current
    if (busy || !id) return
    newCaptionFocus.current = null
    const input = document.getElementById(captionId(id))
    input?.scrollIntoView({ block: "nearest" })
    input?.focus({ preventScroll: true })
  })

  const addButtons = useRef(new Map<string, HTMLButtonElement>())
  const removeButtons = useRef(new Map<string, HTMLButtonElement>())
  const zoneRemoveButtons = useRef(new Map<string, HTMLButtonElement>())
  const addZoneButton = useRef<HTMLButtonElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  // 다음 렌더 뒤 옮길 포커스(업로드·저장이 끝난 뒤 옮긴다, content-save.tsx)
  const focusLater = usePendingFocus(busy)
  // 새 시설의 임시 id 번호("new-zone-1", …). 저장할 때 보내지 않는다
  const nextNewZoneId = useRef(0)

  const focusAdd = (zoneId: string) => () =>
    addButtons.current.get(zoneId)?.focus()
  // 아래쪽 칸은 화면 밖에 있을 수 있어 보이게 스크롤한 뒤 포커스를 둔다
  const focusZoneName = (zoneId: string) => () => {
    const input = document.getElementById(zoneNameId(zoneId))
    input?.scrollIntoView({ block: "nearest" })
    input?.focus({ preventScroll: true })
  }

  function addZone() {
    nextNewZoneId.current += 1
    const id = `new-zone-${nextNewZoneId.current}`
    setZones((current) => addFacilityZone(current, id))
    reset()
    focusLater(focusZoneName(id))
  }

  function renameZone(zoneId: string, name: string) {
    setZones((current) => renameFacilityZone(current, zoneId, name))
    if (nameErrors.has(zoneId)) {
      setNameErrors((current) => {
        const next = new Map(current)
        next.delete(zoneId)
        return next
      })
    }
    reset()
  }

  function removeZone(zoneId: string) {
    const target = focusAfterZoneRemove(zones, zoneId)
    setZones((current) => removeFacilityZone(current, zoneId))
    reset()
    focusLater(
      target.kind === "zone"
        ? () => zoneRemoveButtons.current.get(target.id)?.focus()
        : () => addZoneButton.current?.focus(),
    )
  }

  function changeCaption(id: string, caption: string) {
    setZones((current) => setFacilityPhotoCaption(current, id, caption))
    reset()
  }

  function removePhoto(id: string) {
    const target = focusAfterRemove(zones, id)
    setZones((current) => removeFacilityPhoto(current, id))
    reset()
    if (target)
      focusLater(
        target.kind === "photo"
          ? () => removeButtons.current.get(target.id)?.focus()
          : focusAdd(target.zoneId),
      )
  }

  function save() {
    // 이름 문제(빈 이름·20자 넘음·같은 이름)는 서버로 보내기 전에 그 칸 아래에 알린다. 규칙은 서버 검사와 같다
    const errors = checkFacilityZones(zones)
    setNameErrors(errors)
    const firstProblem = zones.find(({ id }) => errors.has(id))
    if (firstProblem) {
      reset()
      focusLater(focusZoneName(firstProblem.id))
      return
    }
    const input = toFacilityGalleryZones(zones)
    runSave(() => saveFacilityGallery(input), {
      // 저장된 이름(다듬은 값)으로 맞추고 새 시설도 이제 저장된 시설로 본다(다음 × 부터 확인 창을 띄운다)
      onSuccess: () => setZones((current) => markFacilityZonesSaved(current)),
      onSettled: () => {
        focusLater(() => saveButton.current?.focus())
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="내부시설"
        actions={
          <>
            {/* 의료진 "+ 원장 추가"와 같은 자리·모양. 새 시설은 목록 맨 아래에 붙는다 */}
            <Button
              ref={addZoneButton}
              type="button"
              variant="outline"
              disabled={busy}
              onClick={addZone}
            >
              + 시설 추가
            </Button>
            <SaveStatus
              saving={saving}
              state={saveState}
              label="내부시설 저장 결과"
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
      <SiteCard className="flex flex-col">
        {zones.length === 0 ? (
          <p className="text-body text-muted-foreground">
            시설이 없습니다. 위쪽 &ldquo;+ 시설 추가&rdquo;로 만들어 주세요.
          </p>
        ) : null}
        {zones.map(({ id: zoneId, name, isNew, photos }) => {
          const displayName = zoneDisplayName(name)
          const nameError = nameErrors.get(zoneId)
          const nameInputId = zoneNameId(zoneId)
          return (
            <section
              key={zoneId}
              aria-labelledby={`facility-zone-${zoneId}`}
              className="flex flex-col gap-3 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
            >
              {/* 시설 이름이 곧 입력 칸이라 제목은 화면 낭독기의 제목 이동용으로만 둔다 */}
              <h2 id={`facility-zone-${zoneId}`} className="sr-only">
                {displayName}
              </h2>
              <div className="flex items-start gap-2">
                <FormField
                  id={nameInputId}
                  label="시설 이름"
                  required
                  error={nameError}
                  className="min-w-0 flex-1"
                >
                  {/* 사진 장수는 이름 칸 바로 옆에 둔다(전에 제목 옆에 있던 자리) */}
                  <div className="flex items-center gap-3">
                    <Input
                      id={nameInputId}
                      value={name}
                      onChange={(event) =>
                        renameZone(zoneId, event.target.value)
                      }
                      readOnly={saving}
                      required
                      maxLength={FACILITY_NAME_MAX}
                      autoComplete="off"
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={
                        nameError ? `${nameInputId}-error` : undefined
                      }
                      className="min-w-0 flex-1 sm:max-w-xs"
                    />
                    <span className="shrink-0 text-label text-muted-foreground">
                      {photos.length}장
                    </span>
                  </div>
                </FormField>
                {/* 제목 줄 오른쪽 끝의 큰 × (공통 RemoveButton md). 저장한 시설은 확인 창을 띄운다 */}
                <PersonRemoveButton
                  displayName={displayName}
                  isNew={isNew}
                  disabled={busy}
                  registerRef={(element) => {
                    if (element) zoneRemoveButtons.current.set(zoneId, element)
                    return () => {
                      zoneRemoveButtons.current.delete(zoneId)
                    }
                  }}
                  onRemove={() => removeZone(zoneId)}
                  description={ZONE_REMOVE_DESCRIPTION}
                />
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {photos.map(({ id, photo, caption }, index) => {
                  const photoLabel = `${displayName} ${index + 1}번째 사진`
                  return (
                    <li key={id} className="relative flex flex-col gap-2">
                      {/* 공개 화면과 같이 사진 전체를 줄여 넣는다(contain). 자르지 않아 올린 사진이 그대로 보인다 */}
                      <Photo
                        image={photo}
                        fit="contain"
                        sizes="(min-width: 1024px) 180px, (min-width: 768px) 25vw, 50vw"
                        className="aspect-4/3 w-full"
                      />
                      {/* 작은 캡션 칸(필수 아님). 타일 폭이 좁아 높이 36px·라벨 글자로 줄인다.
                          보이는 라벨은 "캡션"뿐이라 화면 낭독기에는 어느 사진의 칸인지 덧붙여 읽힌다 */}
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor={captionId(id)}
                          className="text-caption font-medium text-muted-foreground"
                        >
                          캡션<span className="sr-only"> ({photoLabel})</span>
                        </label>
                        <Input
                          id={captionId(id)}
                          value={caption}
                          onChange={(event) =>
                            changeCaption(id, event.target.value)
                          }
                          readOnly={saving}
                          maxLength={FACILITY_CAPTION_MAX}
                          autoComplete="off"
                          className="h-9 min-h-9 px-2 py-1 text-label! md:text-label!"
                        />
                      </div>
                      {/* 누르는 영역은 44px, 보이는 동그라미는 그 안의 28px */}
                      {/* 표지 위 역서 × 와 같은 작은 동그라미(공통 RemoveButton sm) */}
                      <RemoveButton
                        ref={(element) => {
                          if (element) removeButtons.current.set(id, element)
                          return () => {
                            removeButtons.current.delete(id)
                          }
                        }}
                        size="sm"
                        aria-label={`${photoLabel} 삭제`}
                        disabled={busy}
                        onClick={() => removePhoto(id)}
                        className="absolute top-0 right-0"
                      />
                    </li>
                  )
                })}
                {/* self-start: 사진 칸은 캡션 칸만큼 길어 같은 줄의 이 칸도 늘어난다. 칸 높이를 "+ 추가" 타일(사진과 같은 4:3)에 맞춘다 */}
                <li className="flex flex-col gap-1 self-start">
                  <AddPhotoTile
                    displayName={displayName}
                    disabled={busy}
                    uploading={photoAdd.isUploading(zoneId)}
                    error={photoAdd.errorOf(zoneId)}
                    registerRef={(element) => {
                      if (element) addButtons.current.set(zoneId, element)
                      return () => {
                        addButtons.current.delete(zoneId)
                      }
                    }}
                    onPick={(file) =>
                      photoAdd.change(zoneId, file, facilityPhotoAlt(name))
                    }
                  />
                </li>
              </ul>
            </section>
          )
        })}
      </SiteCard>
    </div>
  )
}

// 점선 "+ 추가" 칸(사진과 같은 4:3). 누르면 곧바로 파일 고르기 창을 연다(사용자 승인 2026-12-23, 작은 입력 창 없음).
// 고르기·올리기·오류 문구는 의료진 "사진 바꾸기"와 같은 부품을 쓴다(photo-change.tsx useFilePicker·PickerStatus).
// 올리는 동안은 칸 안 글자 자리에 스피너를 바로 보이고(누른 동작의 반응), 화면 낭독기에는 아래 상태 문구로 읽힌다.
// 실패하면 포커스가 이 칸으로 돌아오고 칸 아래에 오류 문구가 보인다
function AddPhotoTile({
  displayName,
  disabled,
  uploading,
  error,
  registerRef,
  onPick,
}: {
  displayName: string
  /** 업로드·저장 중이면 true */
  disabled: boolean
  /** 이 시설에 사진을 올리는 중인지 */
  uploading: boolean
  error: string | null
  /** 사진을 뺀 뒤 포커스를 이 칸으로 옮길 때 쓰는 ref 등록 */
  registerRef: (element: HTMLButtonElement | null) => () => void
  /** 올리기를 시작했으면 true */
  onPick: (file: File) => boolean
}) {
  const { buttonRef, inputRef, errorId, open, picked } = useFilePicker(
    disabled,
    onPick,
  )
  return (
    <>
      <button
        ref={(element) => {
          buttonRef.current = element
          const unregister = registerRef(element)
          return () => {
            buttonRef.current = null
            unregister()
          }
        }}
        type="button"
        aria-label={`${displayName} 사진 추가`}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={open}
        className={`flex aspect-4/3 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card text-label font-bold text-primary transition-colors hover:border-brand-accent-text hover:text-brand-accent-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none active:border-brand-accent-text active:text-brand-accent-text ${rawButtonDisabled}`}
      >
        {uploading ? (
          <ButtonSpinner className="size-8 text-primary" />
        ) : (
          "+ 추가"
        )}
      </button>
      <span role="status" className="sr-only">
        {uploading ? `${displayName} 사진 올리는 중` : ""}
      </span>
      {/* 스피너는 칸 안에 그리므로 여기서는 숨긴 파일 칸과 오류 문구만 쓴다 */}
      <PickerStatus
        inputRef={inputRef}
        errorId={errorId}
        onPicked={picked}
        displayName={displayName}
        uploading={false}
        error={error}
      />
    </>
  )
}

export { AdminContentFacilities }
