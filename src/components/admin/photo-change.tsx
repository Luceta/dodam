import { Camera } from "lucide-react"
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type RefObject,
} from "react"

import { Button } from "@/components/site/button"
import { FieldError } from "@/components/site/form-field"
import { LoadingSpinner } from "@/components/site/loading-spinner"

import { rawButtonDisabled } from "./content-save"
import { checkMediaFile, mediaAccept, type UploadedMedia } from "./media-upload"
import { useMediaUpload } from "./use-media-upload"

// 의료진·상담진 "사진 바꾸기"(Task 024-3). 훅을 쓰므로 클라이언트 컴포넌트(content-doctors.tsx·content-counselors.tsx)에서만 불러온다.
// - 버튼을 누르면 숨긴 파일 칸을 열고, 고르면 바로 media 로 올려 미리 보기를 바꾼다. 공개 화면에는 "저장"을 눌러야 나간다.
// - 사진 설명 글(alt)은 묻지 않는다(staff-edit.ts photoAltFor). 오류는 버튼 아래에 문구로 알린다.
// - 옛 사진 media 문서는 지우지 않는다(내부시설 ×와 같다. 다른 곳에서 쓸 수 있고 지우면 되돌릴 수 없다).

/** 사람별 사진 올리기 상태. 한 번에 한 장만 올린다(올리는 동안 화면의 다른 버튼도 비활성).
 * folder 는 bucket 안 폴더(media-folder.ts. 의료진 doctors, 상담진 counselors, 치료 프로그램 programs, 내부시설 facilities).
 * 구분 값은 보통 문서 id(숫자)이고, 내부시설 "+ 추가"는 시설 줄 id(문자열)로 부른다 */
function usePhotoChange<Key extends number | string = number>(
  folder: string,
  onUploaded: (personId: Key, media: UploadedMedia) => void,
) {
  const upload = useMediaUpload()
  const [uploading, startUpload] = useTransition()
  const [uploadingId, setUploadingId] = useState<Key | null>(null)
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({})

  const setError = (personId: Key, message: string | null) =>
    setErrors((current) => {
      const next = { ...current }
      if (message) next[personId] = message
      else delete next[personId]
      return next
    })

  /** 올리기를 시작했으면 true(형식이 맞지 않으면 문구만 보여 주고 false) */
  function change(personId: Key, file: File, alt: string): boolean {
    const problem = checkMediaFile(file)
    setError(personId, problem)
    if (problem) return false
    setUploadingId(personId)
    startUpload(async () => {
      const result = await upload(file, alt, folder)
      setUploadingId(null)
      if (!result.ok) {
        setError(personId, result.message)
        return
      }
      onUploaded(personId, result.media)
    })
    return true
  }

  return {
    uploading,
    change,
    isUploading: (personId: Key) => uploading && uploadingId === personId,
    errorOf: (personId: Key) => errors[personId] ?? null,
  }
}

// "사진 바꾸기" 버튼 + 숨긴 파일 칸 + 올리는 중 표시 + 오류 문구. PersonRow 의 사진 아래에 둔다
// 사진이 아직 없는 새 사람은 label="사진 고르기"로 부른다
function PhotoChangeButton({
  displayName,
  label = "사진 바꾸기",
  disabled,
  uploading,
  error,
  onPick,
}: {
  displayName: string
  label?: string
  /** 업로드·저장 중이면 true */
  disabled: boolean
  /** 이 사람의 사진을 올리는 중인지 */
  uploading: boolean
  error: string | null
  /** 올리기를 시작했으면 true */
  onPick: (file: File) => boolean
}) {
  const { buttonRef, inputRef, errorId, open, picked } = useFilePicker(
    disabled,
    onPick,
  )
  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        className="px-2"
        aria-label={`${displayName} ${label}`}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={open}
      >
        {label}
      </Button>
      <PickerStatus
        inputRef={inputRef}
        errorId={errorId}
        onPicked={picked}
        displayName={displayName}
        uploading={uploading}
        error={error}
      />
    </>
  )
}

// 표지(사진) 자체를 누르는 버튼(의료진 역서, 사용자 요청 2026-12-22: 카드 아래 "표지 바꾸기" 버튼 대신).
// 누르면 PhotoChangeButton 과 같이 숨긴 파일 칸을 연다. 마우스를 올리거나 키보드로 포커스하면
// 표지 아래쪽에 흰 띠(카드 면 + 러스트 글자, 대비 4.51)로 label 을 보여 준다. 마우스가 없는 휴대폰·태블릿에서는 늘 보인다.
// 반투명 덮개는 쓰지 않는다(사진 위 글자 대비를 보장할 수 없다)
function PhotoChangeCover({
  displayName,
  label,
  disabled,
  uploading,
  error,
  onPick,
  children,
}: {
  displayName: string
  label: string
  disabled: boolean
  uploading: boolean
  error: string | null
  onPick: (file: File) => boolean
  /** 표지 사진이나 빈 표지 자리. 버튼 폭을 채운다 */
  children: ReactNode
}) {
  const { buttonRef, inputRef, errorId, open, picked } = useFilePicker(
    disabled,
    onPick,
  )
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${displayName} ${label}`}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={open}
        className={`group relative block w-full rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none ${rawButtonDisabled}`}
      >
        {children}
        <span
          aria-hidden
          className="absolute inset-x-px bottom-px flex min-h-11 items-center justify-center gap-1 rounded-b-lg border-t border-border bg-card px-1 text-label font-bold text-brand-accent-text opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100 pointer-coarse:opacity-100"
        >
          <Camera aria-hidden strokeWidth={1.5} className="size-5 shrink-0" />
          {label}
        </span>
      </button>
      <PickerStatus
        inputRef={inputRef}
        errorId={errorId}
        onPicked={picked}
        displayName={displayName}
        uploading={uploading}
        error={error}
      />
    </>
  )
}

/** 숨긴 파일 칸을 여는 버튼의 공통 상태(내부시설 "+ 추가" 칸도 쓴다, content-facilities.tsx) */
function useFilePicker(disabled: boolean, onPick: (file: File) => boolean) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()
  // 올리는 동안 버튼이 disabled 라 포커스가 빠진다. 끝나면 버튼으로 돌려놓는다(intake-switch.tsx 와 같다)
  const returnFocus = useRef(false)

  useEffect(() => {
    if (!returnFocus.current || disabled) return
    returnFocus.current = false
    buttonRef.current?.focus()
  }, [disabled])

  return {
    buttonRef,
    inputRef,
    errorId,
    open: () => inputRef.current?.click(),
    picked: (file: File) => {
      returnFocus.current = onPick(file)
    },
  }
}

// 숨긴 파일 칸 + 올리는 중 표시 + 오류 문구
function PickerStatus({
  inputRef,
  errorId,
  onPicked,
  displayName,
  uploading,
  error,
}: {
  inputRef: RefObject<HTMLInputElement | null>
  errorId: string
  onPicked: (file: File) => void
  displayName: string
  uploading: boolean
  error: string | null
}) {
  return (
    <>
      {/* 파일 칸은 보이지 않게 두고 버튼으로 연다. 같은 파일을 다시 골라도 change 가 오도록 값을 비운다 */}
      <input
        ref={inputRef}
        type="file"
        accept={mediaAccept}
        hidden
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ""
          if (!file) return
          onPicked(file)
        }}
      />
      {uploading ? (
        <LoadingSpinner label={`${displayName} 사진 올리기 결과`} />
      ) : null}
      {error ? (
        <div role="alert">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      ) : null}
    </>
  )
}

export {
  PhotoChangeButton,
  PhotoChangeCover,
  PickerStatus,
  useFilePicker,
  usePhotoChange,
}
