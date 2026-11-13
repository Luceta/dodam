"use client"

import { useRouter } from "next/navigation"
import { useLayoutEffect, useRef } from "react"
import type { ReactNode } from "react"

// 요청마다 새로 읽는 화면을 "기억한 화면 먼저, 뒤에서 새로 받기"로 보여 준다(사용자 결정 2026-11-14).
// 브라우저는 이런 화면을 한동안 기억한다(next.config.ts 의 staleTimes.dynamic). 다시 들어오면 기억한 화면이 로딩 없이 바로 뜨고,
// 이 컴포넌트가 서버에 새 내용을 요청해 받는 대로 조용히 바꾼다. 그래서 오래 기억해도 옛 내용이 남지 않는다.
// - stamp: 서버가 이 화면을 만든 시각. 이미 본 stamp 가 다시 보이면 기억한 화면이라는 뜻이라 새로 받는다.
//   새로 받은 화면은 stamp 가 달라 다시 받지 않는다(처음 들어올 때도 받지 않는다).
// - hideUntilFresh: 개인정보·관리자 화면용. 기억한 내용은 보여 주지 않고 새로 받은 뒤에 보여 준다
//   (열람 권한이 끝난 글의 원문이나 옛 접수 목록이 잠깐이라도 보이지 않게). 화면이 그려지기 전에 가린다.
const seenStamps = new Set<string>()

function RefreshWhenRemembered({
  id,
  stamp,
  hideUntilFresh = false,
  children,
}: {
  /** 화면 종류 이름(예: "intake"). stamp 와 묶어 이미 본 화면인지 가린다 */
  id: string
  stamp: number
  hideUntilFresh?: boolean
  children?: ReactNode
}) {
  const router = useRouter()
  const boxRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const key = `${id}:${stamp}`
    const remembered = seenStamps.has(key)
    if (boxRef.current) boxRef.current.hidden = hideUntilFresh && remembered
    if (remembered) router.refresh()
    else seenStamps.add(key)
  }, [id, stamp, hideUntilFresh, router])

  if (children === undefined) return null
  return <div ref={boxRef}>{children}</div>
}

export { RefreshWhenRemembered }
