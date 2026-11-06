"use client"

import { X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/site/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/site/dialog"
import { toKstDate } from "@/lib/kst"

// 진료 일정 팝업과 접힌 안내 줄(PRD F004). 둘은 동시에 보이지 않는다.
// - 홈(mode "home"): 들어올 때 팝업을 띄운다. 보지 않기 기록이 있으면 접힌 줄로 시작한다.
// - 오시는 길(mode "line"): 접힌 줄로 시작하고 "일정 보기"로 연다.
// 배경을 어둡게 하지 않는 떠 있는 카드다(모바일 화면 아래, 데스크톱 오른쪽 위). 포커스 가두기·ESC 는 site/dialog 가 맡는다.
// 보지 않기는 (팝업 id, 내용 버전)으로 localStorage 에 표시 설정만 저장한다(저장 방식은 확인 필요 26번).

type HideRecord = { until: "forever" } | { until: string }

const storageKey = (id: number, version: number) =>
  `dodam-popup-hide:${id}:${version}`

function readHidden(id: number, version: number, today: string): boolean {
  try {
    const raw = localStorage.getItem(storageKey(id, version))
    if (!raw) return false
    const record = JSON.parse(raw) as HideRecord
    return record.until === "forever" || record.until === today
  } catch {
    return false
  }
}

function writeHidden(id: number, version: number, until: string) {
  try {
    localStorage.setItem(storageKey(id, version), JSON.stringify({ until }))
  } catch {
    // 저장할 수 없는 환경(사생활 보호 모드 등)이면 이번 방문에서만 닫힌다
  }
}

export type SchedulePopupProps = {
  mode: "home" | "line"
  popupId: number
  contentVersion: number
  title: string
  body: string
  closureLines: string[]
  doctorLines: string[]
  intakeLine?: string
  allowHideToday: boolean
  allowHideForever: boolean
  /** 접힌 줄의 안내 글 */
  summary: string
}

function SchedulePopup({
  mode,
  popupId,
  contentVersion,
  title,
  body,
  closureLines,
  doctorLines,
  intakeLine,
  allowHideToday,
  allowHideForever,
  summary,
}: SchedulePopupProps) {
  // 서버에서는 보지 않기 기록을 알 수 없어, 홈은 브라우저에서 확인한 뒤에 팝업이나 줄을 그린다
  const [state, setState] = useState<"pending" | "open" | "collapsed">(
    mode === "line" ? "collapsed" : "pending",
  )

  useEffect(() => {
    if (mode !== "home") return
    const hidden = readHidden(popupId, contentVersion, toKstDate(new Date()))
    // 브라우저 저장소를 읽은 결과로 처음 상태를 정한다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(hidden ? "collapsed" : "open")
  }, [mode, popupId, contentVersion])

  // 팝업을 닫으면 그 자리에 생기는 접힌 줄로 포커스를 옮긴다(열린 동안 줄이 없어 트리거로 돌아갈 수 없다)
  const lineRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (state === "open") wasOpen.current = true
    if (state === "collapsed" && wasOpen.current) lineRef.current?.focus()
  }, [state])

  const hide = (until: string) => {
    writeHidden(popupId, contentVersion, until)
    setState("collapsed")
  }

  return (
    <>
      {state === "collapsed" ? (
        <section
          aria-label="진료 일정"
          className="mx-auto w-full max-w-5xl px-4 md:px-6"
        >
          <button
            ref={lineRef}
            type="button"
            onClick={() => setState("open")}
            className="group flex min-h-11 w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-card px-4 py-2 text-left transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="rounded-sm bg-secondary px-2 text-caption font-medium text-secondary-foreground">
              진료 일정
            </span>
            <span className="order-3 min-w-0 basis-full text-body text-foreground sm:order-2 sm:basis-0 sm:flex-1">
              {summary}
            </span>
            <span className="order-2 ml-auto text-label text-primary underline underline-offset-4 group-hover:text-main-hover sm:order-3">
              {mode === "line" ? "일정 보기" : "다시 보기"}
            </span>
          </button>
        </section>
      ) : null}

      <Dialog
        open={state === "open"}
        onOpenChange={(open) => setState(open ? "open" : "collapsed")}
      >
        <DialogContent className="top-auto bottom-20 left-1/2 max-w-md -translate-y-0 xl:top-24 xl:right-28 xl:bottom-auto xl:left-auto xl:translate-x-0">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle>{title}</DialogTitle>
            <DialogClose
              aria-label="닫기"
              className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden className="size-5" />
            </DialogClose>
          </div>
          {body ? (
            <p className="mt-3 text-body text-foreground">{body}</p>
          ) : null}
          {closureLines.length > 0 ? (
            <section aria-label="이번 달 휴진" className="mt-4">
              <h3 className="text-label font-medium text-brand-accent-text">
                이번 달 휴진
              </h3>
              <ul className="mt-1 flex flex-col gap-1 text-body text-foreground">
                {closureLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {doctorLines.length > 0 ? (
            <section aria-label="원장님 휴진" className="mt-4">
              <h3 className="text-label font-medium text-brand-accent-text">
                원장님 휴진
              </h3>
              <ul className="mt-1 flex flex-col gap-1 text-body text-foreground">
                {doctorLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {intakeLine ? (
            <p className="mt-4 text-body text-foreground">{intakeLine}</p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {allowHideForever ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => hide("forever")}
              >
                이 공지 다시 보지 않기
              </Button>
            ) : null}
            {allowHideToday ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => hide(toKstDate(new Date()))}
              >
                오늘 하루 보지 않기
              </Button>
            ) : null}
            <DialogClose render={<Button type="button" variant="outline" />}>
              닫기
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { SchedulePopup }
