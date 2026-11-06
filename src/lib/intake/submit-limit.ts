import "server-only"

import { SUBMIT_LIMITS } from "./policy"
import { hashIp } from "./protect"
import { isAllowed, type CounterRule, type CounterStore } from "./rate-limit"

// 새 글 제출 제한(확인 필요 18번 잠정). 같은 접속 IP 의 제출을 창(window) 단위로 센다.
// 비밀번호 해싱·DB 저장 전에 부른다. 키에는 IP 의 HMAC 만 쓴다. 저장소는 부르는 쪽이 넘긴다(access.ts createCounterStore).

const rules: CounterRule[] = SUBMIT_LIMITS.map(({ limit, minutes }) => ({
  kind: "window",
  limit,
  minutes,
}))

export function submitLimitKey(ip: string, minutes: number): string {
  return `submit-${minutes}m.${hashIp(ip)}`
}

/** 이번 제출을 세고, 어느 창이든 한도를 넘었으면 false */
export async function allowSubmit(
  counters: CounterStore,
  ip: string,
  now: Date,
): Promise<boolean> {
  const rows = await Promise.all(
    rules.map((rule) =>
      counters.increment(submitLimitKey(ip, rule.minutes), now, rule),
    ),
  )
  return rows.every((row, index) => isAllowed(row, rules[index]))
}
