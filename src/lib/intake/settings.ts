import "server-only"

import { cache } from "react"

import { getIntakePayload } from "./access"

// 접수 마감 스위치(intake-settings.isOpen)를 요청마다 읽는다(PRD 13-2: 스위치를 바꾼 뒤 첫 새로고침에 반영).
// 캐시하지 않으므로 부르는 쪽이 <Suspense> 안에서 connection() 뒤에 부른다.
// Global 의 read 는 막혀 있어 서버 코드가 overrideAccess 로 읽는다. 값이 없으면 기본값(열림)이다.
// 한 화면의 여러 Suspense 영역이 함께 불러도 DB 는 요청마다 한 번만 읽는다(React cache, 요청 범위).
export const getIntakeIsOpen = cache(async (): Promise<boolean> => {
  const payload = await getIntakePayload()
  const settings = await payload.findGlobal({
    slug: "intake-settings",
    depth: 0,
    overrideAccess: true,
  })
  return settings.isOpen !== false
})
