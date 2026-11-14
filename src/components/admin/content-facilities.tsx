"use client"

import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"
import { Photo } from "@/components/site/photo"
import type { FacilityZone } from "@/lib/content/types"

import { AdminPopup } from "./admin-popup"
import { saveFacilityGallery } from "./content-actions"
import {
  rawButtonDisabled,
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminFacilityZone } from "./content-types"
import {
  appendFacilityPhoto,
  checkFacilityPhotoInput,
  focusAfterRemove,
  placeBeside,
  removeFacilityPhoto,
  toFacilityGalleryItems,
  type BesidePlacement,
  type FacilityPhotoErrors,
  type FacilityPhotoField,
} from "./facility-gallery-edit"
import { mediaAccept } from "./media-upload"
import { useMediaUpload } from "./use-media-upload"

// 2차 어드민 내부시설 관리(PRD F026, 어드민 와이어프레임 버전 8 #facilities).
// 구역 5개마다 사진 장수, 사진별 삭제(×), 점선 "+ 추가" 칸을 그린다(Task 024-2 에서 동작 연결).
// - 목록은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveFacilityGallery 로 통째로 저장한다(서버가 넘긴 값이 처음 값).
// - "+ 추가"는 그 구역 아래에 작은 입력 창을 연다(사용자 확정). 추가를 누르면 사진을 media 로 바로 올리고 목록 끝에 붙인다.
//   올린 사진은 "저장"을 눌러야 공개 화면에 나간다.
// - ×는 목록에서만 뺀다. media 문서는 지우지 않는다(다른 곳에서 쓸 수 있고 지우면 되돌릴 수 없다). 확인 질문은 와이어프레임에 없어 두지 않는다.
// - 저장하지 않고 떠날 때의 경고는 범위 밖(Task 024-2 notes).
const ADD_DIALOG_ID = "facility-add-dialog"
// 입력 창의 폭(w-72)과 타일 사이 간격(ml-3·mr-3). 자리를 잴 때 쓴다
const ADD_POPUP_WIDTH = 288
const ADD_POPUP_GAP = 12

const fieldIds: Record<FacilityPhotoField, string> = {
  file: "facility-add-file",
  caption: "facility-add-caption",
}
const fieldOrder: readonly FacilityPhotoField[] = ["file", "caption"]

type AddInput = { file: File | null; caption: string }

function AdminContentFacilities({
  zones: initialZones,
}: {
  zones: readonly AdminFacilityZone[]
}) {
  const [zones, setZones] = useState(initialZones)
  const [openZone, setOpenZone] = useState<FacilityZone | null>(null)
  const [addPlacement, setAddPlacement] = useState<BesidePlacement>({
    side: "right",
  })
  const [fieldErrors, setFieldErrors] = useState<FacilityPhotoErrors>({})
  const [addError, setAddError] = useState<string | null>(null)
  const [uploading, startUpload] = useTransition()
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const upload = useMediaUpload()
  const busy = uploading || saving

  const addButtons = useRef(new Map<FacilityZone, HTMLButtonElement>())
  const removeButtons = useRef(new Map<string, HTMLButtonElement>())
  const saveButton = useRef<HTMLButtonElement>(null)
  // 다음 렌더 뒤 옮길 포커스(업로드·저장이 끝난 뒤 옮긴다, content-save.tsx)
  const focusLater = usePendingFocus(busy)
  const nextNewId = useRef(0)

  // 다른 화면으로 갔다 돌아왔을 때 입력 창이 열려 있지 않게 숨겨질 때 닫는다(component-patterns 6.1)
  useLayoutEffect(() => () => setOpenZone(null), [])

  const focusField = (field: FacilityPhotoField) => () =>
    document.getElementById(fieldIds[field])?.focus()
  const focusAdd = (zone: FacilityZone) => () =>
    addButtons.current.get(zone)?.focus()

  function openAdd(zone: FacilityZone) {
    // 창을 "+ 추가" 타일 바로 옆에 띄운다. 구역(사진 격자) 안에서 오른쪽 → 왼쪽 순으로 자리를 찾는다
    const tile = addButtons.current.get(zone)
    const bounds = tile?.closest("section")
    if (tile && bounds) {
      setAddPlacement(
        placeBeside(
          tile.getBoundingClientRect(),
          bounds.getBoundingClientRect(),
          ADD_POPUP_WIDTH,
          ADD_POPUP_GAP,
        ),
      )
    }
    setOpenZone(zone)
    setFieldErrors({})
    setAddError(null)
    focusLater(focusField("file"))
  }

  function closeAdd() {
    if (!openZone) return
    focusLater(focusAdd(openZone))
    setOpenZone(null)
  }

  function submitAdd(zone: FacilityZone, input: AddInput) {
    const found = checkFacilityPhotoInput(input)
    const first = fieldOrder.find((field) => found[field])
    setAddError(null)
    setFieldErrors(found)
    if (first || !input.file) {
      focusLater(focusField(first ?? "file"))
      return
    }
    const file = input.file
    const caption = input.caption.trim()
    startUpload(async () => {
      // 사진 설명 글(alt)은 캡션과 같은 값으로 올린다(사용자 결정 2026-11-14). 설명 글 오류는 캡션 칸에 보여 준다
      const result = await upload(file, caption)
      if (!result.ok) {
        const field: FacilityPhotoField | undefined =
          result.field === "alt" ? "caption" : result.field
        if (field) setFieldErrors({ [field]: result.message })
        else setAddError(result.message)
        focusLater(focusField(field ?? "file"))
        return
      }
      nextNewId.current += 1
      setZones((current) =>
        appendFacilityPhoto(current, zone, {
          id: `new-${nextNewId.current}`,
          mediaId: result.media.id,
          photo: result.media.image,
          caption,
        }),
      )
      reset()
      setOpenZone(null)
      focusLater(focusAdd(zone))
    })
  }

  function removePhoto(id: string) {
    const target = focusAfterRemove(zones, id)
    setZones((current) => removeFacilityPhoto(current, id))
    reset()
    if (target)
      focusLater(
        target.kind === "photo"
          ? () => removeButtons.current.get(target.id)?.focus()
          : focusAdd(target.zone),
      )
  }

  function save() {
    const items = toFacilityGalleryItems(zones)
    runSave(() => saveFacilityGallery(items), {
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
          <SaveStatus
            saving={saving}
            state={saveState}
            label="내부시설 저장 결과"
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
      <SiteCard className="flex flex-col">
        {zones.map(({ zone, label, photos }) => {
          const isAdding = zone === openZone
          return (
            <section
              key={zone}
              aria-labelledby={`facility-zone-${zone}`}
              className="flex flex-col gap-3 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
            >
              <h2
                id={`facility-zone-${zone}`}
                className="text-body font-bold text-foreground"
              >
                {label}
                <span className="ml-2 text-label font-normal text-muted-foreground">
                  {photos.length}장
                </span>
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {photos.map(({ id, photo, caption }) => (
                  <li key={id} className="relative flex flex-col gap-1">
                    <Photo
                      image={photo}
                      sizes="(min-width: 1024px) 180px, (min-width: 768px) 25vw, 50vw"
                      className="aspect-4/3 w-full"
                    />
                    <p className="text-caption wrap-anywhere text-muted-foreground">
                      {caption}
                    </p>
                    {/* 누르는 영역은 44px, 보이는 동그라미는 그 안의 28px */}
                    <button
                      ref={(element) => {
                        if (element) removeButtons.current.set(id, element)
                        return () => {
                          removeButtons.current.delete(id)
                        }
                      }}
                      type="button"
                      aria-label={`${caption} 사진 삭제`}
                      disabled={busy}
                      onClick={() => removePhoto(id)}
                      className={`group absolute top-0 right-0 flex size-11 items-center justify-center rounded-full ${rawButtonDisabled}`}
                    >
                      <span
                        aria-hidden
                        className="flex size-7 items-center justify-center rounded-full border border-input bg-card text-body leading-none text-foreground transition-colors group-hover:border-brand-accent-text group-hover:text-brand-accent-text group-active:border-brand-accent-text group-active:text-brand-accent-text"
                      >
                        ×
                      </span>
                    </button>
                  </li>
                ))}
                {/* relative: 사진 추가 입력 창이 이 타일 옆에 떠서 뜬다 */}
                <li className="relative">
                  <button
                    ref={(element) => {
                      if (element) addButtons.current.set(zone, element)
                      return () => {
                        addButtons.current.delete(zone)
                      }
                    }}
                    type="button"
                    aria-label={`${label} 사진 추가`}
                    aria-haspopup="dialog"
                    aria-expanded={isAdding}
                    aria-controls={isAdding ? ADD_DIALOG_ID : undefined}
                    disabled={busy}
                    onClick={() => (isAdding ? closeAdd() : openAdd(zone))}
                    className={`flex aspect-4/3 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card text-label font-bold text-primary transition-colors hover:border-brand-accent-text hover:text-brand-accent-text active:border-brand-accent-text active:text-brand-accent-text ${rawButtonDisabled}`}
                  >
                    + 추가
                  </button>
                  {isAdding ? (
                    <AddPhotoDialog
                      key={zone}
                      zoneLabel={label}
                      placement={addPlacement}
                      errors={fieldErrors}
                      error={addError}
                      uploading={uploading}
                      disabled={busy}
                      onCancel={closeAdd}
                      onSubmit={(input) => submitAdd(zone, input)}
                    />
                  ) : null}
                </li>
              </ul>
            </section>
          )
        })}
      </SiteCard>
    </div>
  )
}

// "+ 추가"를 눌렀을 때 그 타일 바로 옆에 떠서 뜨는 작은 입력 창(admin-popup.tsx). 사진 격자와 아래 구역을 밀어내지 않는다
// (사용자 결정 2026-11-14: 아래가 아니라 추가 옆에, 칸이 둘뿐이니 작게). 위치 기준은 타일의 li(relative)이고,
// 옆에 자리가 없는 좁은 화면에서만 타일 아래에 구역 폭으로 뜬다. 창 제목은 화면에 보이지 않고 화면 낭독기에만 읽힌다
// 입력 칸은 브라우저 기본 검사 말풍선 대신 칸 아래 오류 문구로 알린다(noValidate). ESC·취소로 닫는다
const addPopupPosition: Record<BesidePlacement["side"], string> = {
  right: "top-0 left-full ml-3 w-72",
  left: "top-0 right-full mr-3 w-72",
  below: "top-full mt-2",
}

function AddPhotoDialog({
  zoneLabel,
  placement,
  errors,
  error,
  uploading,
  disabled,
  onCancel,
  onSubmit,
}: {
  zoneLabel: string
  placement: BesidePlacement
  errors: FacilityPhotoErrors
  /** 어느 칸 것도 아닌 업로드 오류(권한·망 등) */
  error: string | null
  uploading: boolean
  disabled: boolean
  onCancel: () => void
  onSubmit: (input: AddInput) => void
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    const data = new FormData(event.currentTarget)
    const file = data.get("file")
    onSubmit({
      file: file instanceof File && file.name ? file : null,
      caption: String(data.get("caption") ?? ""),
    })
  }

  const describedBy = (field: FacilityPhotoField, hint?: boolean) =>
    [
      hint && `${fieldIds[field]}-hint`,
      errors[field] && `${fieldIds[field]}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined

  return (
    <AdminPopup
      labelledBy={`${ADD_DIALOG_ID}-title`}
      onClose={onCancel}
      locked={uploading}
      className={`${addPopupPosition[placement.side]} p-4`}
      style={
        placement.side === "below"
          ? { left: placement.left, width: placement.width }
          : undefined
      }
    >
      <form
        noValidate
        aria-busy={uploading}
        onSubmit={handleSubmit}
        className="flex flex-col gap-3"
      >
        <h2 id={`${ADD_DIALOG_ID}-title`} className="sr-only">
          {zoneLabel} 사진 추가
        </h2>
        <div id={ADD_DIALOG_ID} className="flex flex-col gap-3">
          <FormField
            id={fieldIds.file}
            label="사진 선택"
            required
            hint="JPG·PNG·WebP"
            error={errors.file}
          >
            <Input
              id={fieldIds.file}
              name="file"
              type="file"
              accept={mediaAccept}
              required
              disabled={uploading}
              aria-invalid={errors.file ? true : undefined}
              aria-describedby={describedBy("file", true)}
              className="text-label! text-foreground md:text-label!"
            />
          </FormField>
          {/* 캡션은 facility-gallery 스키마에서 필수이고 공개 화면이 사진마다 보여 준다.
              사진 설명 글(alt) 칸은 두지 않고 캡션 값으로 채운다(사용자 결정 2026-11-14) */}
          <FormField
            id={fieldIds.caption}
            label="캡션"
            required
            error={errors.caption}
          >
            <Input
              id={fieldIds.caption}
              name="caption"
              required
              autoComplete="off"
              disabled={uploading}
              aria-invalid={errors.caption ? true : undefined}
              aria-describedby={describedBy("caption")}
            />
          </FormField>
          {error ? (
            <div role="alert">
              <FieldError>{error}</FieldError>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {uploading ? <LoadingSpinner label="사진 올리기 결과" /> : null}
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={onCancel}
          >
            취소
          </Button>
          <Button type="submit" disabled={disabled}>
            추가
          </Button>
        </div>
      </form>
    </AdminPopup>
  )
}

export { AdminContentFacilities }
