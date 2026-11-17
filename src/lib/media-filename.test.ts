import { describe, expect, it } from "vitest"

import { safeMediaFilename } from "./media-filename"

describe("safeMediaFilename(사진 저장 이름)", () => {
  it("영문·숫자 이름은 그대로 둔다", () => {
    expect(safeMediaFilename("doctor-1.jpg")).toBe("doctor-1.jpg")
    expect(safeMediaFilename("clinic-program-brain-_map.jpg")).toBe(
      "clinic-program-brain-_map.jpg",
    )
  })

  it("공백은 - 로만 바꾼다(예전 시드 이름과 같다)", () => {
    expect(safeMediaFilename("clinic program-brain _map.jpg")).toBe(
      "clinic-program-brain-_map.jpg",
    )
  })

  it("한글은 빼고 원래 이름의 표시를 붙여 ASCII 만 남긴다", () => {
    const name = safeMediaFilename("doctors-임미정.jpg")
    expect(name).toMatch(/^doctors-[0-9a-f]{8}\.jpg$/)
    expect(name).toMatch(/^[A-Za-z0-9._-]+$/)
  })

  it("한글만 다른 두 이름은 서로 다른 저장 이름이 된다", () => {
    expect(safeMediaFilename("doctors-임미정.jpg")).not.toBe(
      safeMediaFilename("doctors-박미희.jpg"),
    )
  })

  it("같은 이름은 늘 같은 결과이고, 두 번 거쳐도 같다", () => {
    const once = safeMediaFilename("counselor-장수진.png")
    expect(safeMediaFilename("counselor-장수진.png")).toBe(once)
    expect(safeMediaFilename(once)).toBe(once)
  })

  it("이름이 모두 한글이면 file-<표시> 가 된다", () => {
    expect(safeMediaFilename("원장님 사진.JPG")).toMatch(
      /^file-[0-9a-f]{8}\.jpg$/,
    )
  })

  it("확장자가 이상하면 버린다", () => {
    expect(safeMediaFilename("photo.사진")).toMatch(/^photo$/)
    expect(safeMediaFilename("noext")).toBe("noext")
  })
})
