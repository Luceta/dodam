"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FloatingCard } from "@/components/site/floating-card"
import { FieldError } from "@/components/site/form-field"
import { StatusIndicator } from "@/components/site/status-indicator"

import { setIntakeOpen } from "./actions"

// 접수 마감 스위치: 현재 상태(색 점 + 글자)와 켜기/끄기 버튼 하나(PRD 11-2).
// 바꾸기 전에 확인 질문을 띄우고, 확인하면 서버에 저장한 뒤 화면을 다시 읽는다.
// 실패 안내 문구도 원문이 없어 자리 표시다.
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

  // 저장하는 동안 버튼이 disabled 라 focus 가 안 걸린다. 저장이 끝난 뒤 버튼으로 돌려놓는다
  useEffect(() => {
    if (returnFocus.current && !pending) {
      returnFocus.current = false
      toggleRef.current?.focus()
    }
  }, [pending])

  function close() {
    setConfirming(false)
    toggleRef.current?.focus()
  }

  function confirm() {
    startTransition(async () => {
      const result = await setIntakeOpen(!isOpen)
      setFailed(!result.ok)
      setConfirming(false)
      returnFocus.current = true
      router.refresh()
    })
  }

  return (
    <SiteCard className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1">
        <h2 className="text-body font-bold text-foreground">
          접수 마감 스위치
        </h2>
        <StatusIndicator tone={isOpen ? "open" : "closed"}>
          {isOpen ? "열림" : "마감"}
        </StatusIndicator>
        <p className="text-label text-muted-foreground">
          끄면 공개 게시판에서 새 글 작성만 막힙니다.
        </p>
        {failed ? (
          <div role="alert">
            <FieldError>저장하지 못했습니다. 다시 시도해 주세요.</FieldError>
          </div>
        ) : null}
      </div>
      <Button
        ref={toggleRef}
        type="button"
        variant="outline"
        className="md:min-w-24"
        aria-expanded={confirming}
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        {isOpen ? "끄기" : "켜기"}
      </Button>
      {confirming ? (
        <FloatingCard
          title={
            isOpen
              ? "초진 접수를 마감할까요? 공개 게시판에서 새 글을 쓸 수 없게 됩니다."
              : "초진 접수를 다시 열까요? 공개 게시판에서 새 글을 쓸 수 있게 됩니다."
          }
          titleId="admin-intake-switch-confirm"
          actions={
            <>
              <Button
                ref={cancelRef}
                type="button"
                variant="outline"
                disabled={pending}
                onClick={close}
              >
                취소
              </Button>
              <Button type="button" disabled={pending} onClick={confirm}>
                확인
              </Button>
            </>
          }
        />
      ) : null}
    </SiteCard>
  )
}

export { IntakeSwitch }
