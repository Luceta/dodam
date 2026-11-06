import { describe, expect, it } from "vitest"

import { maskAdminName, maskPhone } from "./admin"

describe("maskAdminName", () => {
  it("첫 글자만 남긴다", () => {
    expect(maskAdminName("홍길동")).toBe("홍*")
    expect(maskAdminName(" 김 ")).toBe("김*")
  })
})

describe("maskPhone", () => {
  it("앞 3자리·뒤 4자리만 남긴다", () => {
    expect(maskPhone("010-1234-5678")).toBe("010-****-5678")
    expect(maskPhone("01012345678")).toBe("010-****-5678")
  })
  it("숫자가 너무 짧으면 전부 가린다", () => {
    expect(maskPhone("123")).toBe("****")
  })
})
