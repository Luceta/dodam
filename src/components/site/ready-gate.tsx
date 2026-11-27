"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"
import type { ReactNode } from "react"

import { LoadingSpinner } from "@/components/site/loading-spinner"
import { cn } from "@/lib/utils"

// 본문을 늦게 오는 것(지도, 첫 화면 사진)과 함께 한 번에 보여 준다(사용자 결정 2026-11-13 오시는 길, 2026-11-27 사진 화면).
// 글이 먼저 뜨고 지도·사진이 뒤늦게 채워지면 어색해서, 안쪽에서 "준비됨" 알림이 wait 번 올 때까지 본문 전체를 투명하게 둔다.
// 준비되면 함께 서서히 보인다. 알림이 오지 않아도 timeoutMs 뒤에는 보인다. wait 가 0 이면 기다리지 않는다.
// - 메뉴를 눌러 들어올 때는 늘 기다린다.
// - 주소로 바로 들어온 첫 화면은 hideOnFirstLoad 일 때만 기다린다(오시는 길). 아니면 서버가 보낸 화면을 그대로 보여 준다.
//   본문을 숨겨 보내면 스크립트가 켜질 때까지 아무것도 안 보이기 때문이다.
// - hideOnFirstLoad 화면은 스크립트를 끈 브라우저에서 <noscript> 스타일로 바로 보인다.

/** 첫 화면의 스크립트가 켜졌는지. 그 뒤에 그려지는 게이트는 메뉴를 눌러 들어온 화면이다 */
let appHydrated = false

/** 공개 화면 공통 틀(SiteShell)에 한 번 둔다. 아무것도 그리지 않는다 */
function ReadyGateBoot() {
  useEffect(() => {
    appHydrated = true
  }, [])
  return null
}

const ReadyGateContext = createContext<(() => void) | null>(null)

function ReadyGate({
  wait,
  timeoutMs,
  label,
  hideOnFirstLoad = false,
  children,
}: {
  /** 기다릴 "준비됨" 알림 수. 0 이면 기다리지 않는다 */
  wait: number
  /** 기다리는 최대 시간(ms) */
  timeoutMs: number
  /** 로딩 표시가 화면 낭독기에 읽히는 이름(예: "오시는 길") */
  label: string
  hideOnFirstLoad?: boolean
  children: ReactNode
}) {
  const [ready, setReady] = useState(
    () => wait <= 0 || !(hideOnFirstLoad || appHydrated),
  )
  const remaining = useRef(wait)
  const showNow = useCallback(() => setReady(true), [])
  const markReady = useCallback(() => {
    remaining.current -= 1
    if (remaining.current <= 0) setReady(true)
  }, [])

  useEffect(() => {
    if (ready) return
    const timer = window.setTimeout(showNow, timeoutMs)
    return () => window.clearTimeout(timer)
  }, [ready, showNow, timeoutMs])

  return (
    <ReadyGateContext value={markReady}>
      {hideOnFirstLoad ? (
        <noscript>
          <style>
            {
              "[data-ready-gate]{opacity:1!important}[data-ready-gate-spinner]{display:none!important}"
            }
          </style>
        </noscript>
      ) : null}
      <div className="relative">
        {/* 0.4초 넘게 기다리면 본문 자리에 로딩 표시가 나타난다 */}
        {!ready ? (
          <div data-ready-gate-spinner className="absolute inset-x-0 top-24">
            <LoadingSpinner label={label} />
          </div>
        ) : null}
        <div
          data-ready-gate
          aria-busy={!ready || undefined}
          className={cn(
            "transition-opacity duration-300 motion-reduce:transition-none",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          {children}
        </div>
      </div>
    </ReadyGateContext>
  )
}

/** 첫 화면 사진을 기다리는 최대 시간(ms). 넘으면 본문을 먼저 보여 준다(사용자 결정 2026-11-27) */
const PHOTO_GATE_TIMEOUT_MS = 1000

// 사진이 있는 화면의 본문 게이트. wait 는 첫 화면에 보이는 사진(Photo 의 priority) 수다.
// 사진이 등록되지 않은 자리는 세지 않는다(알림이 오지 않는다).
function PhotoGate({
  wait,
  label,
  children,
}: {
  wait: number
  label: string
  children: ReactNode
}) {
  return (
    <ReadyGate wait={wait} timeoutMs={PHOTO_GATE_TIMEOUT_MS} label={label}>
      {children}
    </ReadyGate>
  )
}

/** 준비됐거나 그리지 못했을 때 부른다. 게이트 밖에서는 null 이다 */
function useReadyGate() {
  return useContext(ReadyGateContext)
}

export { PhotoGate, ReadyGate, ReadyGateBoot, useReadyGate }
