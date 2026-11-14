"use client"

import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Textarea } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"
import type { AdminIntakeDetail } from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

import { deleteIntakeReply, saveIntakeReply } from "./actions"
import { AdminConfirm, AdminPopup, type PopupCloseReason } from "./admin-popup"

// 초진접수 상세의 병원 답변(사용자 결정 2026-11-14: 현재 홈페이지처럼 직원이 글에 답하면 답변완료, 지우면 답변대기).
// - 답변이 없으면 입력 칸과 "답변 올리기". 올리면 답변완료가 되고 작성자는 글 비밀번호로 열었을 때 답변을 본다.
// - 답변이 있으면 내용·답변한 사람(처리자)·답변 일시(처리 일시)와 "고치기"·"삭제". 삭제는 작은 확인 창 뒤 지우고 답변대기로 돌린다.
// 저장·삭제하면 화면을 다시 읽는다(목록·상세의 상태도 같이 바뀐다). 원장·관리자·직원 모두 쓴다(PRD 16장).
type Reply = NonNullable<AdminIntakeDetail["reply"]>

function IntakeReplyBox({
  publicId,
  reply,
}: {
  publicId: string
  reply?: Reply
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(!reply)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const focusAfterPending = useRef<(() => void) | null>(null)
  const id = useId()
  const fieldId = `${id}-reply`
  const deleteTitleId = `${id}-delete-title`
  const deletePopupId = `${id}-delete`

  // 저장하는 동안 버튼이 disabled 라 포커스가 안 걸린다. 끝난 뒤 옮긴다(intake-notice-box.tsx 와 같다)
  useEffect(() => {
    if (pending || !focusAfterPending.current) return
    const focus = focusAfterPending.current
    focusAfterPending.current = null
    focus()
  }, [pending])

  useEffect(() => {
    if (confirming) cancelDeleteRef.current?.focus()
  }, [confirming])

  // 서버가 새 답변을 넘기면(저장·삭제 뒤 다시 읽음) 보기 상태로 맞춘다
  const [shownReply, setShownReply] = useState(reply)
  if (shownReply !== reply) {
    setShownReply(reply)
    setEditing(!reply)
  }

  function startEdit() {
    setEditing(true)
    setError(null)
    // 다음 렌더에 입력 칸이 생긴 뒤 옮긴다
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  function cancelEdit() {
    setEditing(false)
    setError(null)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const body = String(new FormData(event.currentTarget).get("reply") ?? "")
    startTransition(async () => {
      const result = await saveIntakeReply(publicId, body).catch(() => ({
        ok: false as const,
        message: "저장하지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        setError(result.message)
        focusAfterPending.current = () => textareaRef.current?.focus()
        return
      }
      setError(null)
      focusAfterPending.current = () => editButton.current?.focus()
      router.refresh()
    })
  }

  function closeDelete(reason?: PopupCloseReason) {
    setConfirming(false)
    if (reason !== "outside") deleteButton.current?.focus()
  }

  function confirmDelete() {
    startTransition(async () => {
      const result = await deleteIntakeReply(publicId).catch(() => ({
        ok: false as const,
        message: "지우지 못했습니다. 다시 시도해 주세요.",
      }))
      setConfirming(false)
      if (!result.ok) {
        setError(result.message)
        focusAfterPending.current = () => deleteButton.current?.focus()
        return
      }
      setError(null)
      focusAfterPending.current = () => textareaRef.current?.focus()
      router.refresh()
    })
  }

  return (
    <SiteCard className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-body font-bold text-foreground">병원 답변</h2>
        {pending ? <LoadingSpinner label="답변 저장 결과" /> : null}
      </div>
      {editing ? (
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <FormField
            id={fieldId}
            label={reply ? "답변 고치기" : "답변 쓰기"}
            hint="작성자가 글 비밀번호로 글을 열면 보입니다. 올리면 답변완료가 됩니다."
            error={error ?? undefined}
          >
            <Textarea
              ref={textareaRef}
              id={fieldId}
              name="reply"
              rows={4}
              defaultValue={reply?.body ?? ""}
              readOnly={pending}
              aria-invalid={error ? true : undefined}
              aria-describedby={[`${fieldId}-hint`, error && `${fieldId}-error`]
                .filter(Boolean)
                .join(" ")}
            />
          </FormField>
          <div className="flex flex-wrap justify-end gap-2">
            {reply ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={cancelEdit}
              >
                취소
              </Button>
            ) : null}
            <Button type="submit" disabled={pending}>
              {reply ? "저장" : "답변 올리기"}
            </Button>
          </div>
        </form>
      ) : reply ? (
        <div className="flex flex-col gap-3">
          <p className="text-body whitespace-pre-wrap wrap-anywhere text-foreground">
            {reply.body}
          </p>
          <p className="text-label text-muted-foreground">
            {reply.repliedByName || "직원"} ·{" "}
            {formatKstDateTime(reply.repliedAt)}
          </p>
          {error ? (
            <div role="alert">
              <FieldError>{error}</FieldError>
            </div>
          ) : null}
          {/* relative: 삭제 확인 창이 이 줄 아래에 떠서 뜬다(admin-popup.tsx) */}
          <div className="relative flex flex-wrap justify-end gap-2">
            <Button
              ref={editButton}
              type="button"
              variant="outline"
              disabled={pending}
              onClick={startEdit}
            >
              고치기
            </Button>
            <Button
              ref={deleteButton}
              type="button"
              variant="outline"
              aria-haspopup="dialog"
              aria-expanded={confirming}
              aria-controls={confirming ? deletePopupId : undefined}
              disabled={pending}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => (confirming ? closeDelete() : setConfirming(true))}
            >
              삭제
            </Button>
            {confirming ? (
              <AdminPopup
                id={deletePopupId}
                labelledBy={deleteTitleId}
                onClose={closeDelete}
                closeOnOutside
                locked={pending}
                className="top-full right-0 mt-2 w-72 max-w-[calc(100vw-2rem)]"
              >
                <AdminConfirm
                  titleId={deleteTitleId}
                  title="답변을 지울까요?"
                  description="작성자에게 답변이 보이지 않고 답변대기로 돌아갑니다."
                  actions={
                    <>
                      <Button
                        ref={cancelDeleteRef}
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={() => closeDelete()}
                      >
                        취소
                      </Button>
                      <Button
                        type="button"
                        disabled={pending}
                        onClick={confirmDelete}
                      >
                        삭제
                      </Button>
                    </>
                  }
                />
              </AdminPopup>
            ) : null}
          </div>
        </div>
      ) : null}
    </SiteCard>
  )
}

export { IntakeReplyBox }
