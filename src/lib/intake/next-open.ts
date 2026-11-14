import type { IsoDateTime } from "../content/types"

// 화면에 보일 다음 초진 접수 일시. 직원이 정한 일시가 지났으면 null 이다(사용자 결정 2026-11-14).
// 지난 일시를 그대로 두면 "다음 초진 접수 · 11월 10일"처럼 이미 지난 날짜가 보여 헷갈린다. 그 줄은 숨긴다.
// 현재 시각은 부르는 쪽이 요청 시점에 넘긴다(캐시 함수 안에서 현재 시각을 만들지 않는다, kst.ts 규칙).
export function upcomingOpenAt(
  nextOpenAt: IsoDateTime | null,
  now: number,
): IsoDateTime | null {
  if (!nextOpenAt) return null
  return new Date(nextOpenAt).getTime() > now ? nextOpenAt : null
}
