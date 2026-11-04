import "server-only"

import { getIntakePayload } from "./access"

// 접수 마감 스위치(intake-settings.isOpen)를 요청마다 읽는다(PRD 13-2: 스위치를 바꾼 뒤 첫 새로고침에 반영).
// 캐시하지 않으므로 부르는 쪽이 <Suspense> 안에서 connection() 뒤에 부른다.
// Global 의 read 는 막혀 있어 서버 코드가 overrideAccess 로 읽는다. 값이 없으면 기본값(열림)이다.
export async function getIntakeIsOpen(): Promise<boolean> {
  const payload = await getIntakePayload()
  const settings = await payload.findGlobal({
    slug: "intake-settings",
    depth: 0,
    overrideAccess: true,
  })
  return settings.isOpen !== false
}
