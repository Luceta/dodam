"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"

import { Button } from "@/components/site/button"
import { FieldError } from "@/components/site/form-field"
import { StatusIndicator } from "@/components/site/status-indicator"

import { setIntakeOpen } from "./actions"
import { AdminConfirm, AdminPopup, type PopupCloseReason } from "./admin-popup"

// 접수 열기·마감: 초진접수 화면 위쪽의 현재 상태(색 점 + 글자)와 버튼 하나(PRD 17-2, 어드민 와이어프레임 #intake).
// 바꾸기 전에 확인 질문을 띄우고, 확인하면 서버에 저장한 뒤 화면을 다시 읽는다. 마감은 공개 게시판의 새 글 작성만 막는다.
// 확인 질문은 버튼 아래에 떠서 뜨는 작은 창이다(admin-popup.tsx). 아래 공지 상자와 접수 글 표를 밀어내지 않는다.
// 창의 위치 기준은 이 컴포넌트를 담는 줄(content-intake.tsx 의 relative 한 머리 줄)이다.
// 마감 상태 문구("접수 마감"·"접수 열기")와 실패 안내 문구는 와이어프레임에 없어 PRD 의 "접수 열기·마감" 표현을 따랐다.
const POPUP_ID = "admin-intake-switch-popup"
const TITLE_ID = "admin-intake-switch-confirm"

function IntakeSwitch({ isOpen }: { isOpen: boolean }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)
  const returnFocus = useRef(false)
  const [pending, startTransition] = useTransition()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
  }, [confirming])

  // 저장하는 동안 버튼이 disabled 라 focus 가 안 걸린다. 저장이 끝난 뒤 옮긴다:
  // 성공이면 창이 닫혔으니 여는 버튼으로, 실패면 창이 남아 있으니 취소 버튼으로
  useEffect(() => {
    if (returnFocus.current && !pending) {
      returnFocus.current = false
      ;(cancelRef.current ?? toggleRef.current)?.focus()
    }
  }, [pending])

  function close(reason?: PopupCloseReason) {
    setConfirming(false)
    setFailed(false)
    if (reason !== "outside") toggleRef.current?.focus()
  }

  function confirm() {
    startTransition(async () => {
      const result = await setIntakeOpen(!isOpen).catch(() => ({ ok: false }))
      returnFocus.current = true
      if (!result.ok) {
        // 창을 닫지 않고 안에서 알린다. 다시 확인을 누르면 된다
        setFailed(true)
        return
      }
      setFailed(false)
      setConfirming(false)
      router.refresh()
    })
  }

  return (
    <>
      <div
        role="group"
        aria-label="접수 상태"
        className="flex flex-wrap items-center gap-3"
      >
        <StatusIndicator tone={isOpen ? "open" : "closed"}>
          {isOpen ? "접수 열림" : "접수 마감"}
        </StatusIndicator>
        <Button
          ref={toggleRef}
          type="button"
          variant="outline"
          aria-haspopup="dialog"
          aria-expanded={confirming}
          aria-controls={confirming ? POPUP_ID : undefined}
          disabled={pending}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => (confirming ? close() : setConfirming(true))}
        >
          {isOpen ? "접수 마감하기" : "접수 열기"}
        </Button>
      </div>
      {confirming ? (
        <AdminPopup
          id={POPUP_ID}
          labelledBy={TITLE_ID}
          onClose={close}
          closeOnOutside
          locked={pending}
          // 오른쪽 끝을 아래 공지 상자의 안쪽 여백 선(상자 안 버튼들의 오른쪽 끝)에 맞춘다.
          // 상자 테두리와 같은 선에 두면 흰 창과 흰 상자의 테두리가 겹쳐 한 덩어리로 보인다(사용자 지적 2026-11-14)
          className="inset-x-3 top-full mt-2 sm:right-5 sm:left-auto sm:w-80 md:right-6"
        >
          <AdminConfirm
            titleId={TITLE_ID}
            title={
              isOpen ? "초진 접수를 마감할까요?" : "초진 접수를 다시 열까요?"
            }
            description={
              isOpen
                ? "공개 게시판에서 새 글을 쓸 수 없게 됩니다."
                : "공개 게시판에서 새 글을 쓸 수 있게 됩니다."
            }
            error={
              failed ? (
                <FieldError>
                  저장하지 못했습니다. 다시 시도해 주세요.
                </FieldError>
              ) : null
            }
            actions={
              <>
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
                  확인
                </Button>
              </>
            }
          />
        </AdminPopup>
      ) : null}
    </>
  )
}

export { IntakeSwitch }
