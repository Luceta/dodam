"use client"

import { useRouter } from "next/navigation"
import { useLayoutEffect, useRef } from "react"
import type { ReactNode } from "react"

// 브라우저 뒤로·앞으로 가기로 이전 화면이 다시 뜨면 서버에서 새로 받아 바꾼다.
// 뒤로·앞으로 가기는 캐시 설정과 상관없이 이전 화면을 그대로 다시 보여 준다(next 문서 preserving-ui-state.md, glossary "Client Cache").
// - stamp: 서버가 이 화면을 만든 시각. 이미 본 stamp 가 다시 보이면 다시 뜬 화면이라는 뜻이라 새로 받는다.
//   새로 받은 화면은 stamp 가 달라 다시 받지 않는다(처음 들어올 때도 받지 않는다).
// - hideUntilFresh: 개인정보·관리자 화면용. 다시 뜬 내용은 보여 주지 않고 새로 받은 뒤에 보여 준다
//   (열람 권한이 끝난 글의 원문이나 옛 접수 목록이 뒤로 가기로 다시 보이지 않게). 화면이 그려지기 전에 가린다.
// 초진 접수 게시판에는 쓰지 않는다. router.refresh 는 브라우저가 기억한 게시판을 지워 다음 방문에 다시 기다리게 한다(2026-11-14 실측).
// 게시판은 내용만 다시 받는 fresh-intake-board.tsx 를 쓴다.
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
