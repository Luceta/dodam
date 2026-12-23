"use client"

import { useRouter } from "next/navigation"
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"

import {
  AdminConfirm,
  AdminPopup,
  type PopupCloseReason,
  usePendingFocus,
} from "./admin-popup"
import { deleteIntakeNotice, saveIntakeNotice } from "./intake-notice-actions"
import {
  parseNoticeInput,
  type AdminIntakeNotice,
  type NoticeCategory,
  type NoticeField,
} from "./intake-notice-input"

// 초진접수 화면의 공지 상자(F021, 어드민 와이어프레임 #intake·#notices).
// "+ 공지 쓰기"와 공지별 "고치기"는 같은 창(제목·내용 두 칸, 취소·올리기)을 열고, "삭제"는 확인 질문 뒤 지운다.
// 창은 누른 버튼 아래에 떠서 뜨고(admin-popup.tsx) 아래 목록과 접수 글 표를 밀어내지 않는다(사용자 결정 2026-11-14).
// 쓰기 창은 상자 머리 줄 아래에, 고치기·삭제 확인 창은 그 공지 줄 아래에 붙는다.
// 올리거나 지우면 화면을 다시 읽어 목록을 새로 받는다. 초진 접수 게시판 위쪽 공지에는 저장 훅이 반영한다.
// 열 때 첫 칸(확인 창은 취소)으로 포커스를 옮기고 닫으면 연 버튼으로 돌려놓는다.
// 공지사항 화면(/admin/notices)의 일반 공지도 이 상자를 쓴다(category "general", 사용자 요청 2026-12-23). 구분마다 다른 건 아래 문구뿐이다.
const EDITOR_ID = "intake-notice-editor"
const EDITOR_TITLE_ID = "intake-notice-editor-title"
const DELETE_ID = "intake-notice-delete"
const DELETE_TITLE_ID = "intake-notice-delete-title"

const copyByCategory: Record<
  NoticeCategory,
  { heading: string; place: string; deleteDescription: string }
> = {
  intake: {
    heading: "초진접수 공지",
    place: "초진접수",
    deleteDescription: "초진 접수 게시판 위쪽에서도 사라집니다.",
  },
  general: {
    heading: "올린 공지",
    place: "공지사항",
    deleteDescription:
      '홈 "도담 소식"과 초진 접수 게시판 위쪽에서도 사라집니다.',
  },
}

type Editor = { id?: number; title: string; body: string }
type FormError = { message: string; field?: NoticeField }

function IntakeNoticeBox({
  notices,
  category = "intake",
}: {
  notices: readonly AdminIntakeNotice[]
  category?: NoticeCategory
}) {
  const copy = copyByCategory[category]
  const router = useRouter()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [formError, setFormError] = useState<FormError | null>(null)
  const [deleting, setDeleting] = useState<AdminIntakeNotice | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const writeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  // 저장·삭제하는 동안 버튼이 disabled 라 focus 가 안 걸린다. 끝난 뒤 옮긴다
  const focusLater = usePendingFocus(pending)

  const editorKey = editor ? (editor.id ?? "new") : null
  useEffect(() => {
    if (editorKey !== null) titleRef.current?.focus()
  }, [editorKey])

  const deletingId = deleting?.id ?? null
  useEffect(() => {
    if (deletingId !== null) cancelDeleteRef.current?.focus()
  }, [deletingId])

  // 창을 연 버튼으로 포커스를 돌려놓는다. 그 버튼이 사라졌으면(공지를 지운 뒤) "+ 공지 쓰기"로 간다
  function restoreFocus() {
    const opener = openerRef.current
    openerRef.current = null
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus()
      else writeRef.current?.focus()
    })
  }

  function openEditor(next: Editor, opener: HTMLElement) {
    openerRef.current = opener
    setDeleting(null)
    setFormError(null)
    setListError(null)
    setEditor(next)
  }

  function closeEditor() {
    setEditor(null)
    setFormError(null)
    restoreFocus()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!editor || pending) return
    const parsed = parseNoticeInput(editor)
    if (!parsed.ok) {
      setFormError(parsed)
      if (parsed.field === "body") bodyRef.current?.focus()
      else titleRef.current?.focus()
      return
    }
    startTransition(async () => {
      const result = await saveIntakeNotice(parsed.value, category).catch(
        () => ({
          ok: false as const,
          message: "저장하지 못했습니다. 다시 시도해 주세요.",
        }),
      )
      if (!result.ok) {
        setFormError({ message: result.message })
        return
      }
      setEditor(null)
      setFormError(null)
      focusLater(restoreFocus)
      router.refresh()
    })
  }

  function askDelete(notice: AdminIntakeNotice, opener: HTMLElement) {
    openerRef.current = opener
    setEditor(null)
    setFormError(null)
    setListError(null)
    setDeleting(notice)
  }

  function cancelDelete(reason?: PopupCloseReason) {
    setDeleting(null)
    if (reason === "outside") openerRef.current = null
    else restoreFocus()
  }

  function confirmDelete() {
    if (!deleting || pending) return
    const target = deleting
    startTransition(async () => {
      const result = await deleteIntakeNotice(target.id, category).catch(
        () => ({
          ok: false as const,
          message: "지우지 못했습니다. 다시 시도해 주세요.",
        }),
      )
      setDeleting(null)
      if (!result.ok) setListError(result.message)
      focusLater(restoreFocus)
      router.refresh()
    })
  }

  const isNew = editor !== null && editor.id === undefined

  // 쓰기·고치기 창. 쓰던 글이 사라지지 않게 바깥을 눌러도 닫지 않는다(ESC·취소로만 닫는다)
  function renderEditor(current: Editor) {
    return (
      <AdminPopup
        id={EDITOR_ID}
        labelledBy={EDITOR_TITLE_ID}
        onClose={closeEditor}
        locked={pending}
        className="top-full right-0 mt-2 w-full p-5 md:w-xl"
      >
        <form noValidate onSubmit={submit}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <h2
              id={EDITOR_TITLE_ID}
              className="text-body font-bold text-foreground"
            >
              {current.id === undefined
                ? `${copy.place} › 공지 쓰기`
                : `${copy.place} › 공지 고치기`}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {pending ? (
                <LoadingSpinner label="공지 올리기 결과" className="mr-1" />
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={closeEditor}
              >
                취소
              </Button>
              <Button type="submit" disabled={pending}>
                올리기
              </Button>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {formError && !formError.field ? (
              <div role="alert">
                <FieldError>{formError.message}</FieldError>
              </div>
            ) : null}
            <FormField
              id="intake-notice-title"
              label="제목"
              error={
                formError?.field === "title" ? formError.message : undefined
              }
            >
              <Input
                ref={titleRef}
                id="intake-notice-title"
                name="title"
                value={current.title}
                autoComplete="off"
                readOnly={pending}
                aria-invalid={formError?.field === "title" || undefined}
                aria-describedby={
                  formError?.field === "title"
                    ? "intake-notice-title-error"
                    : undefined
                }
                onChange={(event) =>
                  setEditor({ ...current, title: event.target.value })
                }
              />
            </FormField>
            <FormField
              id="intake-notice-body"
              label="내용"
              error={
                formError?.field === "body" ? formError.message : undefined
              }
            >
              <Textarea
                ref={bodyRef}
                id="intake-notice-body"
                name="body"
                rows={6}
                value={current.body}
                readOnly={pending}
                aria-invalid={formError?.field === "body" || undefined}
                aria-describedby={
                  formError?.field === "body"
                    ? "intake-notice-body-error"
                    : undefined
                }
                onChange={(event) =>
                  setEditor({ ...current, body: event.target.value })
                }
              />
            </FormField>
          </div>
        </form>
      </AdminPopup>
    )
  }

  return (
    <SiteCard className="flex flex-col gap-3">
      {/* relative: 쓰기 창이 이 줄 아래에 떠서 뜬다 */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h2
          id="intake-notices-title"
          className="text-body font-bold text-foreground"
        >
          {copy.heading}
        </h2>
        <Button
          ref={writeRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isNew}
          aria-controls={isNew ? EDITOR_ID : undefined}
          disabled={pending}
          onClick={(event) =>
            isNew
              ? closeEditor()
              : openEditor({ title: "", body: "" }, event.currentTarget)
          }
        >
          + 공지 쓰기
        </Button>
        {editor && isNew ? renderEditor(editor) : null}
      </div>
      {notices.length === 0 ? (
        <p className="text-label text-muted-foreground">
          올린 공지가 없습니다.
        </p>
      ) : (
        <ul aria-labelledby="intake-notices-title" className="flex flex-col">
          {notices.map((notice) => {
            const isEditing = editor?.id === notice.id
            const isDeleting = deleting?.id === notice.id
            return (
              // relative: 고치기 창과 삭제 확인 창이 이 줄 아래에 떠서 뜬다
              <li
                key={notice.id}
                className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-3 last:border-b-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-[1_1_12rem] flex-col">
                  <span className="text-body wrap-anywhere text-foreground">
                    {notice.title}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {notice.dateLabel}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    aria-haspopup="dialog"
                    aria-expanded={isEditing}
                    aria-controls={isEditing ? EDITOR_ID : undefined}
                    aria-label={`${notice.title} 고치기`}
                    disabled={pending}
                    onClick={(event) =>
                      isEditing
                        ? closeEditor()
                        : openEditor(
                            {
                              id: notice.id,
                              title: notice.title,
                              body: notice.body,
                            },
                            event.currentTarget,
                          )
                    }
                  >
                    고치기
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 text-muted-foreground"
                    aria-haspopup="dialog"
                    aria-expanded={isDeleting}
                    aria-controls={isDeleting ? DELETE_ID : undefined}
                    aria-label={`${notice.title} 삭제`}
                    disabled={pending}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) =>
                      isDeleting
                        ? cancelDelete()
                        : askDelete(notice, event.currentTarget)
                    }
                  >
                    삭제
                  </Button>
                </div>
                {editor && isEditing ? renderEditor(editor) : null}
                {isDeleting ? (
                  <AdminPopup
                    id={DELETE_ID}
                    labelledBy={DELETE_TITLE_ID}
                    onClose={cancelDelete}
                    closeOnOutside
                    locked={pending}
                    className="top-full right-0 mt-2 w-full sm:w-80"
                  >
                    <AdminConfirm
                      titleId={DELETE_TITLE_ID}
                      title="이 공지를 지울까요?"
                      description={copy.deleteDescription}
                      actions={
                        <>
                          <Button
                            ref={cancelDeleteRef}
                            type="button"
                            variant="outline"
                            disabled={pending}
                            onClick={() => cancelDelete()}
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
              </li>
            )
          })}
        </ul>
      )}
      {listError ? (
        <div role="alert">
          <FieldError>{listError}</FieldError>
        </div>
      ) : null}
    </SiteCard>
  )
}

export { IntakeNoticeBox }
