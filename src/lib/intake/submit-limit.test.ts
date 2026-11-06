// 새 글 제출 제한(submit-limit.ts, 값은 policy.ts SUBMIT_LIMITS 잠정)
import { randomBytes } from "node:crypto"

import { beforeAll, describe, expect, it } from "vitest"

import { SUBMIT_LIMITS } from "./policy"
import { memoryCounterStore } from "./rate-limit"
import { allowSubmit } from "./submit-limit"

beforeAll(() => {
  // getIntakeKeys 가 네 키를 한꺼번에 읽는다
  for (const name of [
    "INTAKE_ENCRYPTION_KEY",
    "INTAKE_PHONE_HASH_KEY",
    "INTAKE_VIEW_TOKEN_KEY",
    "INTAKE_IP_HASH_KEY",
  ]) {
    process.env[name] = randomBytes(32).toString("base64")
  }
})

const minutes = (base: Date, n: number) => new Date(base.getTime() + n * 60_000)
const start = new Date("2026-11-05T01:00:00.000Z")
const [short, day] = SUBMIT_LIMITS

describe("allowSubmit", () => {
  it(`같은 IP 는 ${short.minutes}분에 ${short.limit}건까지만 허용한다`, async () => {
    const { store } = memoryCounterStore()
    const results = []
    for (let i = 0; i <= short.limit; i++) {
      results.push(await allowSubmit(store, "203.0.113.9", start))
    }
    expect(results).toEqual([...Array(short.limit).fill(true), false])
    // 다른 IP 는 따로 센다
    expect(await allowSubmit(store, "203.0.113.10", start)).toBe(true)
  })

  it(`짧은 창이 지나도 하루 ${day.limit}건을 넘으면 막는다`, async () => {
    const { store } = memoryCounterStore()
    const ip = "203.0.113.11"
    let allowed = 0
    for (let i = 0; i < day.limit + 5; i++) {
      // 짧은 창마다 한 건씩 보낸다
      if (await allowSubmit(store, ip, minutes(start, i * short.minutes))) {
        allowed++
      }
    }
    expect(allowed).toBe(day.limit)
  })
})
