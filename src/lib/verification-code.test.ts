import { describe, expect, it } from "vitest"

import { parseVerificationCode } from "./verification-code"

describe("parseVerificationCode", () => {
  it("코드만 넣으면 그대로 쓴다", () => {
    expect(parseVerificationCode(" abc-DEF_123 ")).toBe("abc-DEF_123")
  })

  it("태그 전체를 넣으면 content 값만 뽑는다", () => {
    expect(
      parseVerificationCode(
        '<meta name="google-site-verification" content="Xy_9-z" />',
      ),
    ).toBe("Xy_9-z")
    expect(
      parseVerificationCode(
        "<meta name='naver-site-verification' content='a1b2c3' />",
      ),
    ).toBe("a1b2c3")
  })

  it("빈 값은 지우기다", () => {
    expect(parseVerificationCode("   ")).toBe("")
  })

  it("허용하지 않는 글자·너무 긴 값은 거부한다", () => {
    expect(parseVerificationCode('"><script>')).toBeNull()
    expect(parseVerificationCode("코드")).toBeNull()
    expect(parseVerificationCode('<meta content="" />')).toBeNull()
    expect(parseVerificationCode("a".repeat(201))).toBeNull()
  })
})
