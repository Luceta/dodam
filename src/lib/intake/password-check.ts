import "server-only"

import { isValidPublicId } from "../ids"
import {
  LOCK_MINUTES,
  MAX_FAILURES,
  POST_LOCK_MINUTES,
  POST_MAX_FAILURES,
} from "./policy"
import { hashIp, hashPassword, verifyPassword } from "./protect"
import {
  isAllowed,
  isLocked,
  type CounterRow,
  type CounterRule,
  type CounterStore,
} from "./rate-limit"

// 글 비밀번호 확인과 시도 제한의 판단(PRD 13-1). 저장소와 현재 시각을 인자로 받는 흐름이라
// 단위 테스트에서 시각을 주입해 잠금·해제를 확인한다. DB 연결은 access.ts 가 맡는다.
//
// 규칙
// - 없는 publicId·형식이 틀린 publicId·틀린 비밀번호는 모두 같은 "invalid"다(존재 여부를 알리지 않는다).
//   없는 글도 더미 해시로 scrypt 를 돌려 처리 시간 차이를 줄인다.
// - 비밀번호를 확인하기 전에 시도를 먼저 센다(rate-limit.ts, 원자적). 병렬 요청도 한도만큼만 확인된다.
// - 두 가지로 센다: (publicId, 접속 IP 의 HMAC) 은 MAX_FAILURES 번에 LOCK_MINUTES 잠금,
//   글 하나 전체(IP 와 상관없이)는 POST_MAX_FAILURES 번에 POST_LOCK_MINUTES 잠금. 어느 쪽이든 잠기면 "locked"다.
// - 없는 글도 같은 방식으로 세므로 잠금도 존재 여부를 알리지 않는다. 성공하면 두 횟수를 0 으로 되돌린다.
// - "locked"에는 다시 확인할 수 있는 시각(lockedUntil)을 함께 준다. 잠긴 키(IP 키·글 키) 중 늦게 풀리는 쪽이다.
//   화면이 남은 시간을 보이고 그동안 입력을 막는 데 쓴다(사용자 결정 2026-11-14). 없는 글도 같은 규칙으로 계산한다.

export type PasswordCheckResult =
  | { ok: true }
  | { ok: false; reason: "invalid" }
  | {
      ok: false
      reason: "locked"
      /** 다시 확인할 수 있는 시각(UTC ISO). 그 전의 시도는 계속 막힌다 */
      lockedUntil: string
    }

export type PasswordCheckStore = CounterStore & {
  /** 글 비밀번호 해시. 글이 없으면 undefined */
  findPasswordHash: (publicId: string) => Promise<string | undefined>
}

const ipRule: CounterRule = {
  kind: "lock",
  limit: MAX_FAILURES,
  minutes: LOCK_MINUTES,
}
const postRule: CounterRule = {
  kind: "lock",
  limit: POST_MAX_FAILURES,
  minutes: POST_LOCK_MINUTES,
}

let dummyHash: Promise<string> | undefined
const getDummyHash = () => (dummyHash ??= hashPassword("dummy-password"))

/** 접속 IP 별 시도 제한 키의 앞부분(그 글의 IP 별 키를 모두 지울 때 쓴다) */
export function rateLimitKeyPrefix(publicId: string): string {
  return `${publicId}.`
}

/** 접속 IP 별 시도 제한 키. IP 원문은 저장하지 않는다 */
export function rateLimitKey(publicId: string, ip: string): string {
  return `${rateLimitKeyPrefix(publicId)}${hashIp(ip)}`
}

/** 잠긴 키 중 늦게 풀리는 시각으로 "locked" 결과를 만든다 */
function lockedResult(
  rows: readonly CounterRow[],
  now: Date,
): PasswordCheckResult {
  const until = rows.flatMap((row) =>
    row.lockedUntil && isLocked(row, now) ? [row.lockedUntil.getTime()] : [],
  )
  // 잠금 규칙에서는 한도를 넘은 키가 늘 잠겨 있어 비지 않는다. 비면 짧은 잠금 시간으로 둔다
  const latest =
    until.length > 0
      ? Math.max(...until)
      : now.getTime() + LOCK_MINUTES * 60_000
  return {
    ok: false,
    reason: "locked",
    lockedUntil: new Date(latest).toISOString(),
  }
}

/** 글 하나 전체의 시도 제한 키 */
export function postRateLimitKey(publicId: string): string {
  return `post.${publicId}`
}

export async function checkIntakePassword(
  store: PasswordCheckStore,
  input: { publicId: string; password: string; ip: string; now: Date },
): Promise<PasswordCheckResult> {
  const { publicId, password, ip, now } = input

  // 형식이 틀린 주소는 글이 있을 수 없다. 표를 채우지 않도록 세지 않고, 시간은 같게 쓴다
  if (!isValidPublicId(publicId)) {
    await verifyPassword(password, await getDummyHash())
    return { ok: false, reason: "invalid" }
  }

  const ipKey = rateLimitKey(publicId, ip)
  const postKey = postRateLimitKey(publicId)
  const [ipRow, postRow] = await Promise.all([
    store.increment(ipKey, now, ipRule),
    store.increment(postKey, now, postRule),
  ])
  // 이미 잠겨 있던 키는 비밀번호를 보지 않는다
  if (!isAllowed(ipRow, ipRule) || !isAllowed(postRow, postRule)) {
    return lockedResult([ipRow, postRow], now)
  }

  const stored = await store.findPasswordHash(publicId)
  const matched = await verifyPassword(
    password,
    stored ?? (await getDummyHash()),
  )
  if (stored && matched) {
    await Promise.all([store.reset(ipKey, now), store.reset(postKey, now)])
    return { ok: true }
  }
  // 이번 실패로 한도에 이르렀으면 잠금을 알린다
  return isLocked(ipRow, now) || isLocked(postRow, now)
    ? lockedResult([ipRow, postRow], now)
    : { ok: false, reason: "invalid" }
}
