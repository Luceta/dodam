import { describe, expect, it } from "vitest"

import { legacyPaths, legacyRedirects } from "@/lib/legacy-redirects"

describe("legacyRedirects", () => {
  it("기존 사이트 주소 8개를 모두 영구 이동시킨다", () => {
    const redirects = legacyRedirects()
    expect(redirects).toHaveLength(8)
    expect(redirects.every((redirect) => redirect.permanent)).toBe(true)
  })

  it("한글 주소는 브라우저가 보내는 인코딩 형태로 맞춘다", () => {
    expect(legacyRedirects()).toContainEqual({
      source: "/%EC%9D%98%EB%A3%8C%EC%A7%84",
      destination: "/doctors",
      permanent: true,
    })
  })

  it("새 주소는 모두 사이트 안의 경로다", () => {
    for (const destination of Object.values(legacyPaths)) {
      expect(destination.startsWith("/")).toBe(true)
    }
  })
})
