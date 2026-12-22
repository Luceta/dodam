"use client"

import { useRouter } from "next/navigation"
import { useRef, type FormEvent } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Textarea } from "@/components/site/input"
import { StatusIndicator } from "@/components/site/status-indicator"
import { defaultRoomClosedNotice } from "@/lib/intake/room-closing"

import {
  AdminConfirm,
  AdminPopup,
  useAnchoredPopup,
  usePendingFocus,
} from "./admin-popup"
import { SaveStatus, useContentSave } from "./content-save"
import {
  saveRoomClosedNotice,
  setRoomIntakeClosed,
} from "./room-closing-actions"
import {
  parseRoomNoticeInput,
  ROOM_NOTICE_MAX,
  type AdminRoomClosing,
} from "./room-closing-input"

// 관리자 초진접수 화면의 "진료실별 접수 마감" 상자(사용자 결정 2026-12-22, 시안 dev/room-closed-preview (c)).
// "다음 초진 접수" 줄과 "초진접수 공지" 상자 사이에 둔다. 1차 어드민의 다른 상자(intake-notice-box.tsx)와 같은 결이다.
// 진료실 번호가 있는 원장마다 한 줄(진료실 번호 순):
// - 왼쪽: 진료실(작고 옅게) + 원장 이름
// - 오른쪽: 상태(색 점 + "접수 열림"/"접수 마감") + 버튼 하나. 전체 접수 스위치(intake-switch.tsx)와 같은 말·모양·흐름이다:
//   버튼 아래에 떠서 뜨는 확인 창 → 저장 → 화면을 다시 읽는다
// - 아래: 마감 안내 문구(여러 줄, 열린 진료실에도 늘 보여 미리 써 둘 수 있다) + 줄마다 "문구 저장"
// 전체 접수 마감(위쪽 스위치)이 우선이다. 전체 마감 중이면 환자는 글쓰기 자체를 할 수 없다.
function RoomClosingBox({ rooms }: { rooms: readonly AdminRoomClosing[] }) {
  if (rooms.length === 0) return null
  return (
    <SiteCard className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2
          id="room-closing-title"
          className="text-body font-bold text-foreground"
        >
          진료실별 접수 마감
        </h2>
        <p className="text-label text-muted-foreground">
          마감한 진료실은 환자 글쓰기에서 고를 수 없고, 누르면 마감 안내 문구가
          뜹니다.
        </p>
      </div>
      <ul aria-labelledby="room-closing-title" className="flex flex-col">
        {rooms.map((room) => (
          <RoomClosingRow key={room.id} room={room} />
        ))}
      </ul>
    </SiteCard>
  )
}

function RoomClosingRow({ room }: { room: AdminRoomClosing }) {
  const roomLabel = `${room.roomNumber}진료실`
  const popupId = `room-closing-popup-${room.id}`
  const titleId = `room-closing-confirm-${room.id}`
  const fieldId = `room-closing-notice-${room.id}`
  const router = useRouter()
  const {
    open: confirming,
    setOpen: setConfirming,
    error,
    setError,
    pending,
    startTransition,
    openerRef: toggleRef,
    cancelRef,
    close,
    dismiss,
  } = useAnchoredPopup()
  // 저장이 끝난 뒤 포커스를 옮긴다: 성공이면 창이 닫혔으니 여는 버튼으로, 실패면 창이 남아 있으니 취소 버튼으로
  const focusLater = usePendingFocus(pending)
  const noticeRef = useRef<HTMLTextAreaElement>(null)
  const { saving, state: saveState, run: runSave } = useContentSave()
  const focusAfterSave = usePendingFocus(saving)

  function confirm() {
    startTransition(async () => {
      const result = await setRoomIntakeClosed({
        id: room.id,
        closed: !room.closed,
      }).catch(() => ({ ok: false as const, message: "" }))
      if (!result.ok) {
        // 창을 닫지 않고 안에서 알린다. 다시 확인을 누르면 된다
        setError(result.message || "저장하지 못했습니다. 다시 시도해 주세요.")
        focusLater(() => cancelRef.current?.focus())
        return
      }
      dismiss()
      focusLater(() => toggleRef.current?.focus())
      router.refresh()
    })
  }

  function saveNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const input = { id: room.id, notice: noticeRef.current?.value ?? "" }
    // 서버와 같은 규칙으로 먼저 검사한다(글자 수 넘침 등). 서버도 다시 검사한다
    const parsed = parseRoomNoticeInput(input)
    if (!parsed.ok) {
      runSave(async () => parsed)
      focusAfterSave(() => noticeRef.current?.focus())
      return
    }
    runSave(() => saveRoomClosedNotice(input), {
      onSuccess: () => router.refresh(),
      onSettled: () => focusAfterSave(() => noticeRef.current?.focus()),
    })
  }

  const noticeError =
    saveState.kind === "failed" ? saveState.message : undefined

  return (
    <li className="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 last:pb-0">
      {/* relative: 확인 창이 이 줄 아래에 떠서 뜬다(아래 문구 칸을 밀어내지 않는다) */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-caption text-muted-foreground">
            {roomLabel}
          </span>
          <span className="text-body text-foreground">{room.doctorName}</span>
        </div>
        <div
          role="group"
          aria-label={`${roomLabel} 접수 상태`}
          className="flex flex-wrap items-center gap-3"
        >
          <StatusIndicator tone={room.closed ? "closed" : "open"}>
            {room.closed ? "접수 마감" : "접수 열림"}
          </StatusIndicator>
          <Button
            ref={toggleRef}
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={confirming}
            aria-controls={confirming ? popupId : undefined}
            aria-label={`${roomLabel} ${room.closed ? "접수 열기" : "접수 마감하기"}`}
            disabled={pending}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => (confirming ? close() : setConfirming(true))}
          >
            {room.closed ? "접수 열기" : "접수 마감하기"}
          </Button>
        </div>
        {confirming ? (
          <AdminPopup
            id={popupId}
            labelledBy={titleId}
            onClose={close}
            closeOnOutside
            locked={pending}
            className="inset-x-0 top-full mt-2 sm:left-auto sm:w-80"
          >
            <AdminConfirm
              titleId={titleId}
              title={
                room.closed
                  ? `${roomLabel} 접수를 다시 열까요?`
                  : `${roomLabel} 접수를 마감할까요?`
              }
              description={
                room.closed
                  ? "환자 글쓰기에서 이 진료실을 다시 고를 수 있게 됩니다."
                  : "환자 글쓰기에서 이 진료실을 고를 수 없게 됩니다."
              }
              error={error ? <FieldError>{error}</FieldError> : null}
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
      </div>
      <form noValidate onSubmit={saveNotice} className="flex flex-col gap-3">
        <FormField
          id={fieldId}
          label="마감 안내 문구"
          hint={`마감 중에 환자가 이 진료실을 누르면 뜨는 안내창에 보입니다. 비워 두면 "${defaultRoomClosedNotice(room.roomNumber)}"만 보입니다.`}
          error={noticeError}
        >
          <Textarea
            ref={noticeRef}
            id={fieldId}
            name="notice"
            rows={3}
            maxLength={ROOM_NOTICE_MAX}
            defaultValue={room.notice}
            aria-invalid={noticeError ? true : undefined}
            aria-describedby={
              noticeError
                ? `${fieldId}-hint ${fieldId}-error`
                : `${fieldId}-hint`
            }
          />
        </FormField>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <SaveStatus
            saving={saving}
            state={saveState}
            label={`${roomLabel} 마감 안내 문구 저장 결과`}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={saving}
            aria-label={`${roomLabel} 마감 안내 문구 저장`}
          >
            문구 저장
          </Button>
        </div>
      </form>
    </li>
  )
}

export { RoomClosingBox }
