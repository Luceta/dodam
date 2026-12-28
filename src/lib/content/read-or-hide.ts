import { unstable_rethrow } from "next/navigation"

import { logActionError } from "../action-log"

// 화면의 일부만 채우는 값(일정 팝업, 도담 소식, 공통 설명 등)을 읽는다. DB 를 못 읽으면 로그를 남기고 undefined 를 돌려준다.
// 이 오류를 그대로 던지면 미리 만들어 둔 본문까지 오류 화면(error.tsx)으로 바뀐다(Supabase 정지 때, 2026-12-28 확인).
// - 부르는 쪽은 undefined 면 그 부분만 숨긴다. 빈 값으로 바꿔 보이지 않는다(provider.ts 규약).
// - "use cache" 바깥에서만 쓴다. 안에서 쓰면 실패한 결과가 캐시에 남는다.
// - 화면의 본문 자체를 읽을 때는 쓰지 않는다. 본문을 못 읽으면 오류 화면이 맞다.
export async function readOrHide<T>(
  what: string,
  read: () => Promise<T>,
): Promise<T | undefined> {
  try {
    return await read()
  } catch (error) {
    // Next 가 흐름 제어에 쓰는 오류(동적 렌더링 전환 등)는 삼키지 않는다(next 문서 unstable_rethrow.md)
    unstable_rethrow(error)
    logActionError(undefined, what, error)
    return undefined
  }
}
