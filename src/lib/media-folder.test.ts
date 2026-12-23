import { describe, expect, it } from "vitest"

import { mediaFolders, staffFolder } from "./media-folder"

describe("사진 저장 폴더", () => {
  it("내부시설은 시설 이름과 상관없이 facilities 한 폴더(시설 이름은 한글로 자유롭게 바뀐다)", () => {
    expect(mediaFolders.facilities).toBe("facilities")
  })

  it("의료진·상담진은 각자 폴더", () => {
    expect(staffFolder("doctor")).toBe("doctors")
    expect(staffFolder("counselor")).toBe("counselors")
  })

  it("폴더 이름은 Supabase 가 받는 영문 소문자·숫자·-·/ 만 쓴다", () => {
    const all = [...Object.values(mediaFolders), staffFolder("doctor")]
    for (const folder of all)
      expect(folder).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/)
  })
})
