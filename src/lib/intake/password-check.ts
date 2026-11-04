import "server-only"

import { isValidPublicId } from "../ids"
import { LOCK_MINUTES, MAX_FAILURES } from "./policy"
import { hashIp, hashPassword, verifyPassword } from "./protect"

// 글 비밀번호 확인과 시도 제한의 판단(PRD 13-1). 저장소와 현재 시각을 인자로 받는 순수한 흐름이라
// 단위 테스트에서 시각을 주입해 잠금·해제를 확인한다. DB 연결은 access.ts 가 맡는다.
//
// 규칙
// - 없는 publicId·형식이 틀린 publicId·틀린 비밀번호는 모두 같은 "invalid"다(존재 여부를 알리지 않는다).
//   없는 글도 더미 해시로 scrypt 를 돌려 처리 시간 차이를 줄인다.
// - 실패는 (publicId, 접속 IP 의 HMAC) 키로 센다. 없는 글도 같은 방식으로 세므로 잠금도 존재 여부를 알리지 않는다.
// - MAX_FAILURES 번째 실패에서 LOCK_MINUTES 동안 잠근다. 잠긴 동안은 비밀번호를 보지 않고 "locked"다.
// - 잠금이 풀린 뒤에는 횟수를 처음부터 센다. 성공하면 그 키의 횟수를 0 으로 되돌린다.

export type PasswordCheckResult =
  { ok: true } | { ok: false; reason: "invalid" | "locked" }

export type RateLimitState = {
  failCount: number
  windowStartedAt: Date
  lockedUntil: Date | null
}

export type PasswordCheckStore = {
  /** 글 비밀번호 해시. 글이 없으면 undefined */
  findPasswordHash: (publicId: string) => Promise<string | undefined>
  getRateLimit: (key: string) => Promise<RateLimitState | undefined>
  saveRateLimit: (key: string, state: RateLimitState) => Promise<void>
}

let dummyHash: Promise<string> | undefined
const getDummyHash = () => (dummyHash ??= hashPassword("dummy-password"))

/** 시도 제한 키. IP 원문은 저장하지 않는다 */
export function rateLimitKey(publicId: string, ip: string): string {
  return `${publicId}.${hashIp(ip)}`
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

  const key = rateLimitKey(publicId, ip)
  const current = await store.getRateLimit(key)
  if (current?.lockedUntil && current.lockedUntil > now) {
    return { ok: false, reason: "locked" }
  }
  // 잠금이 풀렸으면 처음부터 센다
  const previous = current && !current.lockedUntil ? current : undefined

  const stored = await store.findPasswordHash(publicId)
  const matched = await verifyPassword(
    password,
    stored ?? (await getDummyHash()),
  )

  if (stored && matched) {
    if (current && (current.failCount > 0 || current.lockedUntil)) {
      await store.saveRateLimit(key, {
        failCount: 0,
        windowStartedAt: now,
        lockedUntil: null,
      })
    }
    return { ok: true }
  }

  const failCount = (previous?.failCount ?? 0) + 1
  const locked = failCount >= MAX_FAILURES
  await store.saveRateLimit(key, {
    failCount,
    windowStartedAt: previous?.windowStartedAt ?? now,
    lockedUntil: locked
      ? new Date(now.getTime() + LOCK_MINUTES * 60_000)
      : null,
  })
  return { ok: false, reason: locked ? "locked" : "invalid" }
}
