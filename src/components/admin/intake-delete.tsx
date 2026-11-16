"use client"

import { useRouter } from "next/navigation"
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react"

import { Button } from "@/components/site/button"
import { FieldError } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"

import {
  deleteAllIntakePosts,
  deleteIntakePost,
  deleteSelectedIntakePosts,
} from "./actions"
import { AdminConfirm, AdminPopup, type PopupCloseReason } from "./admin-popup"

// 접수 글 지우기(사용자 요청 2026-11-16: Creatorlink 처럼 글마다, 또는 접수를 마감하고 처리를 마친 뒤 전체를 지운다).
// 원장·관리자에게만 보인다(뷰가 canDeleteIntake 로 정한다). 지우면 되돌릴 수 없어 확인 질문을 띄운다.
// 확인 질문은 버튼 아래에 떠서 뜨는 작은 창이다(admin-popup.tsx, intake-switch.tsx 와 같은 방식).
// 지운 뒤에는 목록으로 가서 "n건을 지웠습니다"를 보인다(?deleted=n, content-intake.tsx).
// - 글 삭제: 상세 화면. 그 글과 수정 이력을 지운다.
// - 선택 삭제: 목록. 줄마다 체크하고(이 페이지 모두 선택도 있다) "선택 삭제"로 고른 글만 지운다. 고른 것은 쪽을 옮기면 비운다.
// - 전체 삭제: 목록. 접수가 마감된 상태에서만 지우고, 열려 있으면 먼저 마감하라고 알린다.
//   실수로 누르지 않게 "전체 삭제"를 직접 적어야 지우기 버튼이 눌린다.
const CONFIRM_WORD = "전체 삭제"

function useDeletePopup() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const openerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) cancelRef.current?.focus()
  }, [open])

  function close(reason?: PopupCloseReason) {
    setOpen(false)
    setError(null)
    if (reason !== "outside") openerRef.current?.focus()
  }

  return {
    open,
    setOpen,
    error,
    setError,
    pending,
    startTransition,
    openerRef,
    cancelRef,
    close,
  }
}

function IntakeDeleteButton({ publicId }: { publicId: string }) {
  const router = useRouter()
  const id = useId()
  const {
    open,
    setOpen,
    error,
    setError,
    pending,
    startTransition,
    openerRef,
    cancelRef,
    close,
  } = useDeletePopup()

  function confirm() {
    startTransition(async () => {
      const result = await deleteIntakePost(publicId).catch(() => ({
        ok: false as const,
        message: "지우지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        setError(result.message)
        return
      }
      router.replace("/admin?deleted=1")
    })
  }

  return (
    <div className="relative">
      <Button
        ref={openerRef}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-popup` : undefined}
        disabled={pending}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => (open ? close() : setOpen(true))}
      >
        글 삭제
      </Button>
      {open ? (
        <AdminPopup
          id={`${id}-popup`}
          labelledBy={`${id}-title`}
          onClose={close}
          closeOnOutside
          locked={pending}
          className="top-full left-0 mt-2 w-[min(20rem,calc(100vw-2rem))]"
        >
          <AdminConfirm
            titleId={`${id}-title`}
            title="이 접수 글을 지울까요?"
            description="지우면 되돌릴 수 없습니다. 작성자가 고치기 전 내용(수정 이력)도 함께 지워집니다."
            error={error ? <FieldError>{error}</FieldError> : null}
            actions={
              <>
                {pending ? (
                  <LoadingSpinner label="글 삭제 결과" className="mr-1" />
                ) : null}
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => close()}
                >
                  취소
                </Button>
                <Button type="button" disabled={pending} onClick={confirm}>
                  지우기
                </Button>
              </>
            }
          />
        </AdminPopup>
      ) : null}
    </div>
  )
}

function IntakeDeleteAll({
  isOpen,
  totalCount,
}: {
  /** 접수 열림 여부. 열려 있으면 지우지 않고 먼저 마감하라고 알린다 */
  isOpen: boolean
  /** 조건과 관계없는 전체 접수 글 수 */
  totalCount: number
}) {
  const router = useRouter()
  const id = useId()
  const {
    open,
    setOpen,
    error,
    setError,
    pending,
    startTransition,
    openerRef,
    cancelRef,
    close: closePopup,
  } = useDeletePopup()
  const [word, setWord] = useState("")
  const ready = word.trim() === CONFIRM_WORD

  function close(reason?: PopupCloseReason) {
    setWord("")
    closePopup(reason)
  }

  function confirm() {
    if (!ready) return
    startTransition(async () => {
      const result = await deleteAllIntakePosts().catch(() => ({
        ok: false as const,
        message: "지우지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        setError(result.message)
        // 접수가 그사이 열렸을 수 있어 화면의 상태를 다시 읽는다
        router.refresh()
        return
      }
      setWord("")
      setOpen(false)
      router.replace(`/admin?deleted=${result.deleted}`)
    })
  }

  return (
    <div className="relative">
      <Button
        ref={openerRef}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-popup` : undefined}
        disabled={pending}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => (open ? close() : setOpen(true))}
      >
        전체 삭제
      </Button>
      {open ? (
        <AdminPopup
          id={`${id}-popup`}
          labelledBy={`${id}-title`}
          onClose={close}
          closeOnOutside
          locked={pending}
          className="top-full right-0 mt-2 w-[min(22rem,calc(100vw-2rem))]"
        >
          {isOpen ? (
            <AdminConfirm
              titleId={`${id}-title`}
              title="먼저 접수를 마감해 주세요"
              description="전체 삭제는 접수가 마감된 상태에서만 할 수 있습니다. 위쪽의 '접수 마감하기'를 누른 뒤 지워 주세요."
              actions={
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  onClick={() => close()}
                >
                  닫기
                </Button>
              }
            />
          ) : (
            <AdminConfirm
              titleId={`${id}-title`}
              title={`접수 글 ${totalCount}건을 모두 지울까요?`}
              description="조건과 관계없이 모든 접수 글과 수정 이력이 지워지고 되돌릴 수 없습니다. 초진접수 공지는 지우지 않습니다."
              error={error ? <FieldError>{error}</FieldError> : null}
              actions={
                <>
                  {pending ? (
                    <LoadingSpinner label="전체 삭제 결과" className="mr-1" />
                  ) : null}
                  <Button
                    ref={cancelRef}
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => close()}
                  >
                    취소
                  </Button>
                  <Button
                    type="button"
                    disabled={pending || !ready}
                    onClick={confirm}
                  >
                    모두 지우기
                  </Button>
                </>
              }
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`${id}-word`}
                  className="text-label text-foreground"
                >
                  확인을 위해 &lsquo;{CONFIRM_WORD}&rsquo;를 적어 주세요.
                </label>
                <Input
                  id={`${id}-word`}
                  value={word}
                  autoComplete="off"
                  disabled={pending}
                  onChange={(event) => setWord(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") confirm()
                  }}
                />
              </div>
            </AdminConfirm>
          )}
        </AdminPopup>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// 선택 삭제: 목록 표는 서버가 그리고, 줄의 체크 칸·위쪽 막대만 이 상태를 나눠 쓴다
// ---------------------------------------------------------------------------

type Selection = {
  selected: ReadonlySet<string>
  pageIds: readonly string[]
  toggle: (publicId: string, on: boolean) => void
  setAll: (on: boolean) => void
  clear: () => void
}

const SelectionContext = createContext<Selection | null>(null)

function useSelection(): Selection {
  const selection = useContext(SelectionContext)
  if (!selection) throw new Error("IntakeSelection 안에서만 씁니다.")
  return selection
}

/** 지금 쪽의 글 고르기. 쪽이 바뀌면 부르는 쪽이 key 를 바꿔 비운다 */
function IntakeSelection({
  pageIds,
  children,
}: {
  pageIds: readonly string[]
  children: ReactNode
}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const value: Selection = {
    selected,
    pageIds,
    toggle: (publicId, on) =>
      setSelected((current) => {
        const next = new Set(current)
        if (on) next.add(publicId)
        else next.delete(publicId)
        return next
      }),
    setAll: (on) => setSelected(new Set(on ? pageIds : [])),
    clear: () => setSelected(new Set()),
  }
  return (
    <SelectionContext.Provider value={value}>
      {children}
    </SelectionContext.Provider>
  )
}

const checkboxClass =
  "size-5 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"

/** 줄의 체크 칸. 누르는 대상은 44px */
function IntakeSelectCheckbox({
  publicId,
  title,
}: {
  publicId: string
  title: string
}) {
  const { selected, toggle } = useSelection()
  return (
    <label className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        aria-label={`${title} 선택`}
        checked={selected.has(publicId)}
        onChange={(event) => toggle(publicId, event.target.checked)}
        className={checkboxClass}
      />
    </label>
  )
}

/**
 * 목록 위 막대: 이 페이지 모두 선택 + 선택 삭제(고른 건수).
 * 바로 위 "전체 n건"과 헷갈리지 않게 범위를 "이 페이지"로 적고, 표의 "선택" 열·"선택 삭제"와 같은 말을 쓴다(사용자 결정 2026-11-16)
 */
function IntakeSelectionBar() {
  const router = useRouter()
  const id = useId()
  const { selected, pageIds, setAll, clear } = useSelection()
  const {
    open,
    setOpen,
    error,
    setError,
    pending,
    startTransition,
    openerRef,
    cancelRef,
    close,
  } = useDeletePopup()
  const allRef = useRef<HTMLInputElement>(null)
  const count = selected.size
  const all = pageIds.length > 0 && count === pageIds.length

  // 일부만 고르면 모두 선택 칸은 "일부" 표시(indeterminate)다. HTML 속성이 없어 직접 넣는다
  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = count > 0 && !all
  }, [count, all])

  function confirm() {
    startTransition(async () => {
      const result = await deleteSelectedIntakePosts([...selected]).catch(
        () => ({
          ok: false as const,
          message: "지우지 못했습니다. 다시 시도해 주세요.",
        }),
      )
      if (!result.ok) {
        setError(result.message)
        return
      }
      clear()
      setOpen(false)
      router.replace(`/admin?deleted=${result.deleted}`)
    })
  }

  return (
    <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 pb-3">
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-body text-foreground">
        <input
          ref={allRef}
          type="checkbox"
          checked={all}
          onChange={(event) => setAll(event.target.checked)}
          className={checkboxClass}
        />
        이 페이지 모두 선택
      </label>
      <Button
        ref={openerRef}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-popup` : undefined}
        disabled={pending || count === 0}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => (open ? close() : setOpen(true))}
      >
        선택 삭제{count > 0 ? ` (${count}건)` : ""}
      </Button>
      {open ? (
        <AdminPopup
          id={`${id}-popup`}
          labelledBy={`${id}-title`}
          onClose={close}
          closeOnOutside
          locked={pending}
          className="top-full left-0 w-[min(20rem,calc(100vw-2rem))]"
        >
          <AdminConfirm
            titleId={`${id}-title`}
            title={`고른 글 ${count}건을 지울까요?`}
            description="지우면 되돌릴 수 없습니다. 작성자가 고치기 전 내용(수정 이력)도 함께 지워집니다."
            error={error ? <FieldError>{error}</FieldError> : null}
            actions={
              <>
                {pending ? (
                  <LoadingSpinner label="선택 삭제 결과" className="mr-1" />
                ) : null}
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => close()}
                >
                  취소
                </Button>
                <Button type="button" disabled={pending} onClick={confirm}>
                  지우기
                </Button>
              </>
            }
          />
        </AdminPopup>
      ) : null}
    </div>
  )
}

export {
  IntakeDeleteAll,
  IntakeDeleteButton,
  IntakeSelectCheckbox,
  IntakeSelection,
  IntakeSelectionBar,
}
