import { notFound } from "next/navigation"
import { afterEach, describe, expect, it, vi } from "vitest"

import { readOrHide } from "./read-or-hide"

afterEach(() => vi.restoreAllMocks())

describe("readOrHide", () => {
  it("읽은 값을 그대로 돌려준다", async () => {
    await expect(readOrHide("읽기", async () => [1, 2])).resolves.toEqual([
      1, 2,
    ])
  })

  it("실패하면 로그를 남기고 undefined 를 돌려준다", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const result = await readOrHide("일정 읽기", async () => {
      throw new Error("연결 실패")
    })
    expect(result).toBeUndefined()
    expect(log).toHaveBeenCalledWith("일정 읽기 실패: Error: 연결 실패")
  })

  it("Next 의 흐름 제어 오류는 다시 던진다", async () => {
    await expect(readOrHide("읽기", async () => notFound())).rejects.toThrow()
  })
})
