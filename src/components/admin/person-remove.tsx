"use client"

import { useId, useState, type ReactNode } from "react"

import { Button } from "@/components/site/button"

import { AdminConfirm, AdminPopup, useAnchoredPopup } from "./admin-popup"
import { rawButtonDisabled } from "./content-save"
import { placeBelowRight, type BelowPlacement } from "./facility-gallery-edit"

/** 확인 창 폭(w-72). 좁은 칸에서 자리를 잴 때 쓴다 */
const CONFIRM_WIDTH = 288

// 의료진·상담진 한 사람 줄의 오른쪽 위 × 버튼(사용자 결정 2026-11-14: 퇴사·교체 대비).
// 기존 사람은 버튼 아래에 작은 확인 창을 띄운 뒤 목록에서 뺀다. 아직 저장하지 않은 새 사람은 확인 없이 바로 뺀다.
// 목록에서 빼기만 하고, 위쪽 "저장"을 눌러야 DB 에서 지워진다(완전 삭제, 되돌릴 수 없음).
// 확인 창은 초진접수 공지 삭제와 같은 방식이다(admin-popup.tsx: 떠서 뜨고 본문을 밀지 않음, 바깥을 누르면 닫힘).
// 모양은 내부시설 사진 ×와 같다: 누르는 영역 44px, 보이는 동그라미 28px.
// 의료진 역서 ×도 같이 쓴다(사용자 요청 2026-12-22): 확인 문구(title·description)와 놓을 자리(className)를 바꾸고,
// 좁은 표지 칸 위에 있어 popupBounds 를 넘기면 창이 그 구역 밖(화면 밖)으로 나가지 않게 열 때 자리를 잰다.
function PersonRemoveButton({
  displayName,
  isNew,
  disabled,
  registerRef,
  onRemove,
  title,
  description = '위쪽 "저장"을 누르면 홈페이지에서도 지워지고, 저장한 뒤에는 되돌릴 수 없습니다.',
  className = "relative shrink-0",
  popupBounds,
  compact = false,
}: {
  displayName: string
  /** 아직 저장하지 않은 새 사람이면 확인 없이 뺀다 */
  isNew: boolean
  disabled: boolean
  /** 부르는 쪽이 × 버튼을 기억해 두었다가 다른 사람을 뺀 뒤 포커스를 옮긴다(React 19 ref 콜백, 정리 함수 반환) */
  registerRef?: (element: HTMLButtonElement | null) => (() => void) | void
  onRemove: () => void
  /** 확인 창 질문. 없으면 "{이름}을 지울까요?" */
  title?: string
  description?: ReactNode
  /** 버튼을 감싼 칸의 자리. 확인 창의 기준이 되므로 relative·absolute 중 하나여야 한다 */
  className?: string
  /** 확인 창이 넘지 말아야 할 구역. 주면 창 가로 자리·폭을 열 때 잰다 */
  popupBounds?: () => HTMLElement | null
  /** 작은 × (역서 표지 위). 보이는 동그라미만 줄이고 누르는 영역은 44px 그대로 둔다 */
  compact?: boolean
}) {
  // 확인 창 상태(열면 취소로 포커스, 닫으면 × 버튼으로 복귀)는 공용 훅이 맡는다
  const {
    open: asking,
    setOpen: setAsking,
    openerRef: buttonRef,
    cancelRef,
    close,
    dismiss,
  } = useAnchoredPopup()
  const popupId = useId()
  const titleId = useId()
  const [placement, setPlacement] = useState<BelowPlacement | null>(null)

  function openConfirm() {
    const bounds = popupBounds?.()
    const button = buttonRef.current
    setPlacement(
      bounds && button
        ? placeBelowRight(
            button.getBoundingClientRect(),
            bounds.getBoundingClientRect(),
            CONFIRM_WIDTH,
          )
        : null,
    )
    setAsking(true)
  }

  return (
    <div className={className}>
      <button
        ref={(element) => {
          buttonRef.current = element
          const cleanup = registerRef?.(element)
          return () => {
            buttonRef.current = null
            cleanup?.()
          }
        }}
        type="button"
        aria-label={`${displayName} 삭제`}
        aria-haspopup={isNew ? undefined : "dialog"}
        aria-expanded={isNew ? undefined : asking}
        aria-controls={asking ? popupId : undefined}
        disabled={disabled}
        // 확인 창이 열린 채 이 버튼을 다시 누르면 "바깥 누름"으로 닫혔다가 다시 열리지 않게 한다
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => {
          if (isNew) onRemove()
          else if (asking) close()
          else openConfirm()
        }}
        className={`group flex size-11 items-center justify-center rounded-full ${rawButtonDisabled}`}
      >
        <span
          aria-hidden
          className={`flex items-center justify-center rounded-full border border-input bg-card leading-none text-foreground transition-colors ${compact ? "size-5 text-label" : "size-7 text-body"} group-hover:border-brand-accent-text group-hover:text-brand-accent-text group-active:border-brand-accent-text group-active:text-brand-accent-text`}
        >
          ×
        </span>
      </button>
      {asking ? (
        <AdminPopup
          id={popupId}
          labelledBy={titleId}
          onClose={close}
          closeOnOutside
          className={
            placement
              ? "top-full mt-2"
              : "top-full right-0 mt-2 w-72 max-w-[calc(100vw-2rem)]"
          }
          style={
            placement
              ? { left: placement.left, width: placement.width }
              : undefined
          }
        >
          <AdminConfirm
            titleId={titleId}
            title={title ?? `${displayName}을 지울까요?`}
            description={description}
            actions={
              <>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  onClick={() => close()}
                >
                  취소
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    dismiss()
                    onRemove()
                  }}
                >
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

export { PersonRemoveButton }
