"use client"

import { useId } from "react"

import { Button } from "@/components/site/button"

import { AdminConfirm, AdminPopup, useAnchoredPopup } from "./admin-popup"
import { rawButtonDisabled } from "./content-save"

// 의료진·상담진 한 사람 줄의 오른쪽 위 × 버튼(사용자 결정 2026-11-14: 퇴사·교체 대비).
// 기존 사람은 버튼 아래에 작은 확인 창을 띄운 뒤 목록에서 뺀다. 아직 저장하지 않은 새 사람은 확인 없이 바로 뺀다.
// 목록에서 빼기만 하고, 위쪽 "저장"을 눌러야 DB 에서 지워진다(완전 삭제, 되돌릴 수 없음).
// 확인 창은 초진접수 공지 삭제와 같은 방식이다(admin-popup.tsx: 떠서 뜨고 본문을 밀지 않음, 바깥을 누르면 닫힘).
// 모양은 내부시설 사진 ×와 같다: 누르는 영역 44px, 보이는 동그라미 28px.
function PersonRemoveButton({
  displayName,
  isNew,
  disabled,
  registerRef,
  onRemove,
}: {
  displayName: string
  /** 아직 저장하지 않은 새 사람이면 확인 없이 뺀다 */
  isNew: boolean
  disabled: boolean
  /** 부르는 쪽이 × 버튼을 기억해 두었다가 다른 사람을 뺀 뒤 포커스를 옮긴다(React 19 ref 콜백, 정리 함수 반환) */
  registerRef?: (element: HTMLButtonElement | null) => (() => void) | void
  onRemove: () => void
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

  return (
    <div className="relative shrink-0">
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
          else setAsking(true)
        }}
        className={`group flex size-11 items-center justify-center rounded-full ${rawButtonDisabled}`}
      >
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-full border border-input bg-card text-body leading-none text-foreground transition-colors group-hover:border-brand-accent-text group-hover:text-brand-accent-text group-active:border-brand-accent-text group-active:text-brand-accent-text"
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
          className="top-full right-0 mt-2 w-72 max-w-[calc(100vw-2rem)]"
        >
          <AdminConfirm
            titleId={titleId}
            title={`${displayName}을 지울까요?`}
            description={
              '위쪽 "저장"을 누르면 홈페이지에서도 지워지고, 저장한 뒤에는 되돌릴 수 없습니다.'
            }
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
