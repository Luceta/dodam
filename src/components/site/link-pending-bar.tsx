"use client"

import { useLinkStatus } from "next/link"

// 링크를 누른 뒤 다음 화면을 기다리는 동안 화면 맨 위에 얇은 로딩 막대를 띄운다(사용자 결정 2026-11-13).
// <Link> 안에 넣으면 그 링크의 이동이 끝나지 않은 동안만 보인다(next 문서 use-link-status.md).
// 빠른 망에서는 이동이 바로 끝나 보이지 않게 0.15초 뒤에 나타난다. 느린 망에서만 보이는 막대다.
// 화면 맨 위에 겹쳐 그려 링크·머리말의 자리를 바꾸지 않는다. 움직임 줄이기 설정이면 꽉 찬 막대로 멈춰 보인다.
function LinkPendingBar() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <span
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden animate-in fade-in fill-mode-both delay-150 duration-150"
    >
      <span className="block h-full w-2/5 animate-nav-progress bg-primary motion-reduce:w-full motion-reduce:animate-none" />
    </span>
  )
}

export { LinkPendingBar }
