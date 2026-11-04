// 시도 횟수 세기 규칙(rate-limit.ts). access.ts 의 SQL 도 같은 규칙이다.
import { describe, expect, it } from "vitest"

import { isAllowed, nextCounter, type CounterRule } from "./rate-limit"

const minutes = (base: Date, n: number) => new Date(base.getTime() + n * 60_000)
const start = new Date("2026-11-05T01:00:00.000Z")

describe("nextCounter: window", () => {
  const rule: CounterRule = { kind: "window", limit: 3, minutes: 10 }

  it("창 안에서는 한도까지 허용하고 넘으면 막는다", () => {
    let row = nextCounter(undefined, start, rule)
    const allowed = [isAllowed(row, rule)]
    for (let i = 1; i <= 3; i++) {
      row = nextCounter(row, minutes(start, i), rule)
      allowed.push(isAllowed(row, rule))
    }
    expect(allowed).toEqual([true, true, true, false])
  })

  it("창이 지나면 1부터 다시 센다", () => {
    let row = nextCounter(undefined, start, rule)
    row = nextCounter(row, start, rule)
    row = nextCounter(row, start, rule)
    row = nextCounter(row, start, rule)
    expect(isAllowed(row, rule)).toBe(false)
    row = nextCounter(row, minutes(start, 10), rule)
    expect(row.count).toBe(1)
    expect(isAllowed(row, rule)).toBe(true)
  })
})

describe("nextCounter: lock", () => {
  const rule: CounterRule = { kind: "lock", limit: 2, minutes: 15 }

  it("한도에 이르면 잠그고, 잠긴 동안은 한도를 넘어 막는다", () => {
    let row = nextCounter(undefined, start, rule)
    expect(row.lockedUntil).toBeNull()
    row = nextCounter(row, start, rule)
    expect(isAllowed(row, rule)).toBe(true)
    expect(row.lockedUntil).toEqual(minutes(start, 15))
    row = nextCounter(row, minutes(start, 5), rule)
    expect(isAllowed(row, rule)).toBe(false)
    expect(row.lockedUntil).toEqual(minutes(start, 15))
  })

  it("잠금이 풀린 뒤 첫 시도는 1부터 센다", () => {
    let row = nextCounter(undefined, start, rule)
    row = nextCounter(row, start, rule)
    row = nextCounter(row, minutes(start, 15), rule)
    expect(row).toEqual({
      count: 1,
      windowStartedAt: minutes(start, 15),
      lockedUntil: null,
    })
  })
})
