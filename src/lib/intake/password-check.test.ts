// 글 비밀번호 확인·시도 제한(PRD 13-1, 정책 값은 policy.ts 잠정값). 저장소는 테스트용 메모리 구현이다.
import { randomBytes } from "node:crypto"

import { beforeAll, describe, expect, it } from "vitest"

import {
  checkIntakePassword,
  type PasswordCheckStore,
  type RateLimitState,
} from "./password-check"
import { LOCK_MINUTES, MAX_FAILURES } from "./policy"
import { createPublicId, hashPassword } from "./protect"

beforeAll(() => {
  for (const name of [
    "INTAKE_ENCRYPTION_KEY",
    "INTAKE_PHONE_HASH_KEY",
    "INTAKE_VIEW_TOKEN_KEY",
    "INTAKE_IP_HASH_KEY",
  ]) {
    process.env[name] = randomBytes(32).toString("base64")
  }
})

function memoryStore(posts: Record<string, string>) {
  const limits = new Map<string, RateLimitState>()
  const store: PasswordCheckStore = {
    findPasswordHash: async (publicId) => posts[publicId],
    getRateLimit: async (key) => limits.get(key),
    saveRateLimit: async (key, state) => void limits.set(key, state),
  }
  return { store, limits }
}

const minutes = (base: Date, n: number) => new Date(base.getTime() + n * 60_000)

describe("checkIntakePassword", () => {
  const ip = "203.0.113.7"
  const start = new Date("2026-11-04T01:00:00.000Z")

  it("맞는 비밀번호만 통과하고, 틀림·없는 글·형식 오류는 같은 응답이다", async () => {
    const id = createPublicId()
    const { store } = memoryStore({ [id]: await hashPassword("1234") })
    const check = (publicId: string, password: string) =>
      checkIntakePassword(store, { publicId, password, ip, now: start })

    expect(await check(id, "1234")).toEqual({ ok: true })
    const wrong = await check(id, "9999")
    const missing = await check(createPublicId(), "1234")
    const malformed = await check("not-a-public-id", "1234")
    expect(wrong).toEqual({ ok: false, reason: "invalid" })
    expect(missing).toEqual(wrong)
    expect(malformed).toEqual(wrong)
  })

  it(`${MAX_FAILURES}번 틀리면 ${LOCK_MINUTES}분 잠기고, 풀린 뒤 다시 센다`, async () => {
    const id = createPublicId()
    const { store } = memoryStore({ [id]: await hashPassword("1234") })
    const at = (now: Date, password = "0000") =>
      checkIntakePassword(store, { publicId: id, password, ip, now })

    for (let i = 1; i < MAX_FAILURES; i++) {
      expect(await at(minutes(start, i))).toEqual({
        ok: false,
        reason: "invalid",
      })
    }
    expect(await at(minutes(start, MAX_FAILURES))).toEqual({
      ok: false,
      reason: "locked",
    })
    // 잠긴 동안은 맞는 비밀번호도 거부
    const lockedAt = minutes(start, MAX_FAILURES)
    expect(await at(minutes(lockedAt, LOCK_MINUTES - 1), "1234")).toEqual({
      ok: false,
      reason: "locked",
    })
    // 잠금 시각이 지나면 다시 확인한다
    expect(await at(minutes(lockedAt, LOCK_MINUTES), "1234")).toEqual({
      ok: true,
    })
  })

  it("성공하면 실패 횟수를 0 으로 되돌린다", async () => {
    const id = createPublicId()
    const { store, limits } = memoryStore({ [id]: await hashPassword("1234") })
    const at = (password: string) =>
      checkIntakePassword(store, { publicId: id, password, ip, now: start })

    await at("0000")
    await at("0000")
    expect([...limits.values()][0].failCount).toBe(2)
    expect(await at("1234")).toEqual({ ok: true })
    expect([...limits.values()][0].failCount).toBe(0)
  })

  it("없는 글도 같은 방식으로 세어 잠금으로 존재 여부가 드러나지 않는다", async () => {
    const { store } = memoryStore({})
    const id = createPublicId()
    let last
    for (let i = 0; i < MAX_FAILURES; i++) {
      last = await checkIntakePassword(store, {
        publicId: id,
        password: "x",
        ip,
        now: start,
      })
    }
    expect(last).toEqual({ ok: false, reason: "locked" })
  })

  it("시도 기록에 IP 원문이 없다", async () => {
    const id = createPublicId()
    const { store, limits } = memoryStore({})
    await checkIntakePassword(store, {
      publicId: id,
      password: "x",
      ip,
      now: start,
    })
    expect([...limits.keys()][0]).not.toContain(ip)
  })
})
