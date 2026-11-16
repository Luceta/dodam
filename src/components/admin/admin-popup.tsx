"use client"

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type ReactNode,
} from "react"

import { cn } from "@/lib/utils"

// 어드민 팝업: 누른 버튼 근처에 떠서 뜨고 아래 본문을 밀어내지 않는다(사용자 결정 2026-11-14).
// 공개 화면의 "주소가 복사되었습니다" 알림(location/_components/copy-address-button.tsx)과 같은 방식이다:
// 문서 흐름 밖(absolute)에 테두리 + 그림자 카드로 그린다. 배경은 어둡게·흐리게 하지 않는다(PRD 6-5).
// 위치는 부르는 쪽이 정한다. 기준이 될 부모에 relative 를 주고 className 으로 top·right·폭을 넘긴다.
// ESC 로 닫고, closeOnOutside 면 바깥을 눌러도 닫는다(확인 창용. 쓰던 글이 있는 창에는 쓰지 않는다).
// 창을 여는 버튼은 onPointerDown 에서 전파를 멈춰 "바깥 누름"으로 세지 않게 한다(닫혔다가 바로 다시 열리지 않게).
// 뒤 화면을 막지 않는 창이라 포커스를 가두지 않는다. 열 때·닫을 때 포커스 이동은 부르는 쪽이 한다.
export type PopupCloseReason = "escape" | "outside"

function AdminPopup({
  labelledBy,
  onClose,
  closeOnOutside = false,
  locked = false,
  id,
  className,
  style,
  children,
}: {
  /** 창 제목 요소의 id */
  labelledBy: string
  /** 바깥을 눌러 닫혔으면 포커스를 여는 버튼으로 되돌리지 않는다(누른 곳에 둔다) */
  onClose: (reason: PopupCloseReason) => void
  closeOnOutside?: boolean
  /** 저장 중처럼 닫으면 안 될 때 */
  locked?: boolean
  id?: string
  className?: string
  /** 화면을 재서 정한 위치·폭(예: 타일 옆에 자리가 없을 때) */
  style?: CSSProperties
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!closeOnOutside || locked) return
    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        closeRef.current("outside")
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [closeOnOutside, locked])

  return (
    <div
      ref={ref}
      id={id}
      role="dialog"
      aria-labelledby={labelledBy}
      className={cn(
        "absolute z-20 rounded-lg border border-border bg-card text-card-foreground shadow-md",
        className,
      )}
      style={style}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !locked) {
          event.stopPropagation()
          onClose("escape")
        }
      }}
    >
      {children}
    </div>
  )
}

// 확인 질문 창의 내용: 굵은 한 줄 질문 + 작은 설명 + (고르기·입력 칸) + 오른쪽 버튼 줄. 제목 글자(24px)를 쓰지 않는다
function AdminConfirm({
  titleId,
  title,
  description,
  error,
  actions,
  children,
}: {
  titleId: string
  title: string
  description?: ReactNode
  /** 실패 안내. 창을 닫지 않고 안에 보여 준다 */
  error?: ReactNode
  actions: ReactNode
  /** 설명 아래의 고르기·입력 칸(역할 바꾸기·임시 비밀번호) */
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-body font-bold text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="text-label wrap-anywhere text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
      {error ? <div role="alert">{error}</div> : null}
      <div className="flex flex-wrap justify-end gap-2">{actions}</div>
    </div>
  )
}

/**
 * 처리 중에는 버튼이 disabled 라 포커스가 안 걸린다. 돌려준 함수에 포커스 함수를 넘기면 busy 가 풀린 첫 렌더 뒤에 부른다.
 * 콘텐츠 저장·초진 스위치·답변·일정·공지·계정 화면이 같이 쓴다(2026-11-16 리뷰: 파일마다 같은 ref + effect 가 있었다)
 */
function usePendingFocus(busy: boolean) {
  const pendingFocus = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (busy || !pendingFocus.current) return
    const focus = pendingFocus.current
    pendingFocus.current = null
    focus()
  })
  return (focus: () => void) => {
    pendingFocus.current = focus
  }
}

/**
 * 버튼 아래에 떠서 뜨는 확인 창 하나의 상태: 열림, 창 안 오류 문구, 처리 중, 여는 버튼·취소 버튼 ref.
 * 열리면 취소 버튼으로 포커스를 옮기고, 닫으면 여는 버튼으로 되돌린다(바깥을 눌러 닫혔으면 누른 곳에 둔다).
 * 여는 버튼에는 aria-haspopup·aria-expanded·aria-controls 와 onPointerDown 전파 막기(AdminPopup 주석)를 부르는 쪽이 단다
 */
function useAnchoredPopup() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const openerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) cancelRef.current?.focus()
  }, [open])

  /** 처리가 끝나 닫을 때: 오류 문구도 같이 지운다(다음에 열 때 옛 문구가 남지 않게). 포커스는 부르는 쪽이 usePendingFocus 로 옮긴다 */
  function dismiss() {
    setOpen(false)
    setError(null)
  }

  function close(reason?: PopupCloseReason) {
    dismiss()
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
    dismiss,
  }
}

export { AdminConfirm, AdminPopup, useAnchoredPopup, usePendingFocus }
