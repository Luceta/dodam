"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"
import type { IsoDateTime } from "@/lib/content/types"
import { formatKstDateTime, isoToKstLocal } from "@/lib/kst"

import { saveIntakeSchedule } from "./actions"
import { AdminPopup } from "./admin-popup"
import type { IntakeScheduleField } from "./intake-schedule-input"

// 초진접수 화면의 "다음 초진 접수" 한 줄과 고치기 창(사용자 결정 2026-11-14: 2개월마다 바뀌어 직원이 직접 고친다).
// 여기서 정한 일시·안내문은 홈 첫 화면, 초진 접수 게시판 상태 상자, 글쓰기 마감 안내창, 진료 일정 팝업 한 줄에 함께 쓰인다.
// - 줄: "다음 초진 접수 · {일시} · 고치기". 지난 일시는 "지난 일시 · 홈페이지에 보이지 않음"으로 알린다.
// - 창: 공지 쓰기 창과 같은 틀(admin-popup.tsx, 줄 아래에 떠서 뜸, 바깥을 눌러도 닫히지 않음, ESC·취소로 닫음).
//   칸은 다음 접수 일시(한국 시각)와 마감 안내문 두 개다. 저장하면 화면을 다시 읽는다.
const EDITOR_ID = "intake-schedule-editor"
const TITLE_ID = "intake-schedule-editor-title"
const fieldIds: Record<IntakeScheduleField, string> = {
  nextOpenAt: "intake-schedule-next-open",
  closedNotice: "intake-schedule-closed-notice",
}

type FormError = { message: string; field?: IntakeScheduleField }

function IntakeSchedule({
  nextOpenAt,
  isPast,
  closedNotice,
}: {
  /** 저장된 다음 접수 일시. 정하지 않았으면 null */
  nextOpenAt: IsoDateTime | null
  /** 저장된 일시가 이미 지났는지(뷰가 요청 시점에 계산한다) */
  isPast: boolean
  /** 지금 홈페이지에 보이는 마감 안내문(비어 있으면 기본 문장) */
  closedNotice: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<FormError | null>(null)
  const [pending, startTransition] = useTransition()
  const editButton = useRef<HTMLButtonElement>(null)
  // 저장하는 동안 버튼이 disabled 라 포커스가 안 걸린다. 끝난 뒤 옮긴다(intake-notice-box.tsx 와 같다)
  const focusAfterPending = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (pending || !focusAfterPending.current) return
    const focus = focusAfterPending.current
    focusAfterPending.current = null
    focus()
  }, [pending])

  useEffect(() => {
    if (open) document.getElementById(fieldIds.nextOpenAt)?.focus()
  }, [open])

  function close() {
    setOpen(false)
    setError(null)
    editButton.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    const input = {
      nextOpenAt: String(data.get("nextOpenAt") ?? ""),
      closedNotice: String(data.get("closedNotice") ?? ""),
    }
    startTransition(async () => {
      const result = await saveIntakeSchedule(input).catch(() => ({
        ok: false as const,
        message: "저장하지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        const field = "field" in result ? result.field : undefined
        setError({ message: result.message, field })
        focusAfterPending.current = () =>
          document.getElementById(fieldIds[field ?? "nextOpenAt"])?.focus()
        return
      }
      setError(null)
      setOpen(false)
      focusAfterPending.current = () => editButton.current?.focus()
      router.refresh()
    })
  }

  const errorOf = (field: IntakeScheduleField) =>
    error?.field === field ? error.message : undefined
  const describedBy = (field: IntakeScheduleField) =>
    [`${fieldIds[field]}-hint`, errorOf(field) && `${fieldIds[field]}-error`]
      .filter(Boolean)
      .join(" ")

  return (
    <div className="relative flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className="text-body text-foreground">
        다음 초진 접수 ·{" "}
        {nextOpenAt ? (
          <>
            <b>{formatKstDateTime(nextOpenAt)}</b>
            {isPast ? (
              <span className="ml-2 text-label text-muted-foreground">
                지난 일시 · 홈페이지에 보이지 않음
              </span>
            ) : null}
          </>
        ) : (
          <span className="text-muted-foreground">정하지 않음</span>
        )}
      </p>
      <Button
        ref={editButton}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? EDITOR_ID : undefined}
        aria-label="다음 초진 접수 고치기"
        disabled={pending}
        onClick={() => (open ? close() : setOpen(true))}
      >
        고치기
      </Button>
      {open ? (
        <AdminPopup
          id={EDITOR_ID}
          labelledBy={TITLE_ID}
          onClose={close}
          locked={pending}
          className="top-full left-0 mt-2 w-full p-5 sm:w-md"
        >
          <form noValidate onSubmit={submit}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <h2 id={TITLE_ID} className="text-body font-bold text-foreground">
                초진접수 › 다음 접수 고치기
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {pending ? (
                  <LoadingSpinner
                    label="다음 접수 저장 결과"
                    className="mr-1"
                  />
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={close}
                >
                  취소
                </Button>
                <Button type="submit" disabled={pending}>
                  저장
                </Button>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-4">
              {error && !error.field ? (
                <div role="alert">
                  <FieldError>{error.message}</FieldError>
                </div>
              ) : null}
              <FormField
                id={fieldIds.nextOpenAt}
                label="다음 접수 일시"
                hint="한국 시각입니다. 비워 두면 홈페이지에 다음 접수 줄이 보이지 않습니다."
                error={errorOf("nextOpenAt")}
              >
                <Input
                  id={fieldIds.nextOpenAt}
                  name="nextOpenAt"
                  type="datetime-local"
                  defaultValue={nextOpenAt ? isoToKstLocal(nextOpenAt) : ""}
                  readOnly={pending}
                  aria-invalid={errorOf("nextOpenAt") ? true : undefined}
                  aria-describedby={describedBy("nextOpenAt")}
                />
              </FormField>
              <FormField
                id={fieldIds.closedNotice}
                label="마감 안내문"
                hint="접수 마감 중에 글쓰기를 누르면 뜨는 안내창에 보입니다. 비워 두면 기본 문장이 보입니다."
                error={errorOf("closedNotice")}
              >
                <Textarea
                  id={fieldIds.closedNotice}
                  name="closedNotice"
                  rows={3}
                  defaultValue={closedNotice}
                  readOnly={pending}
                  aria-invalid={errorOf("closedNotice") ? true : undefined}
                  aria-describedby={describedBy("closedNotice")}
                />
              </FormField>
            </div>
          </form>
        </AdminPopup>
      ) : null}
    </div>
  )
}

export { IntakeSchedule }
