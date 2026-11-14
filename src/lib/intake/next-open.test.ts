// 화면에 보일 다음 초진 접수 일시(next-open.ts)
import { describe, expect, it } from "vitest"

import { isoDateTime } from "../kst"
import { upcomingOpenAt } from "./next-open"

const at = isoDateTime("2027-01-10T02:00:00.000Z")
const ms = new Date(at).getTime()

describe("upcomingOpenAt", () => {
  it("앞으로의 일시만 남기고 지났거나 그 시각이면 null", () => {
    expect(upcomingOpenAt(at, ms - 1)).toBe(at)
    expect(upcomingOpenAt(at, ms)).toBeNull()
    expect(upcomingOpenAt(at, ms + 1)).toBeNull()
    expect(upcomingOpenAt(null, 0)).toBeNull()
  })
})
