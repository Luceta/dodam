// 치료 프로그램 화면의 편집 순수 함수(program-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminProgram } from "./content-types"
import {
  findProgramProblem,
  programHeading,
  programPhotoAlt,
  replaceProgramPhoto,
  toProgramSaveInput,
  updateProgram,
} from "./program-edit"

const program = (patch: Partial<AdminProgram> = {}): AdminProgram => ({
  number: "01",
  photoMediaId: 7,
  photo: { src: "/api/media/file/a.jpg", alt: "a 사진" },
  name: "브레인맵 기반 평가",
  description: "치료 효과 평가",
  target: "",
  ...patch,
})

describe("updateProgram·replaceProgramPhoto", () => {
  it("고른 자리만 바꾸고 나머지는 같은 객체로 둔다", () => {
    const list = [program(), program({ number: "02", name: "tDCS" })]
    const edited = updateProgram(list, 1, { target: "우울증" })
    expect(edited[0]).toBe(list[0])
    expect(edited[1]).toEqual({ ...list[1], target: "우울증" })

    const image = { src: "/api/media/file/b.jpg", alt: "tDCS 사진" }
    const photoed = replaceProgramPhoto(list, 0, { id: 9, image })
    expect(photoed[0]).toEqual({ ...list[0], photoMediaId: 9, photo: image })
    expect(photoed[1]).toBe(list[1])
  })
})

describe("programHeading·programPhotoAlt", () => {
  it("번호 + 이름, 이름이 비면 번호만", () => {
    expect(programHeading(program())).toBe("01 브레인맵 기반 평가")
    expect(programHeading(program({ name: "  " }))).toBe("01")
  })

  it("사진 설명은 1차와 같은 꼴", () => {
    expect(programPhotoAlt(" rTMS ")).toBe("rTMS 사진")
    expect(programPhotoAlt("")).toBe("치료 프로그램 사진")
  })
})

describe("toProgramSaveInput·findProgramProblem", () => {
  it("저장 값은 번호·사진 주소를 빼고, 사진이 비면 0", () => {
    expect(toProgramSaveInput([program({ photoMediaId: null })])).toEqual([
      {
        photoMediaId: 0,
        name: "브레인맵 기반 평가",
        description: "치료 효과 평가",
        target: "",
      },
    ])
  })

  it("문제가 없으면 null", () => {
    expect(findProgramProblem([program(), program({ number: "02" })])).toBe(
      null,
    )
  })

  it("처음 걸린 프로그램과 칸을 서버와 같은 문구로 알려 준다", () => {
    expect(
      findProgramProblem([program(), program({ number: "02", name: "" })]),
    ).toEqual({
      index: 1,
      field: "name",
      message: "2번째 프로그램: 이름을 입력해 주세요.",
    })
    expect(findProgramProblem([program({ description: " " })])).toEqual({
      index: 0,
      field: "description",
      message: "1번째 프로그램: 설명을 입력해 주세요.",
    })
    expect(findProgramProblem([program({ photoMediaId: null })])).toEqual({
      index: 0,
      field: "photo",
      message: "1번째 프로그램: 사진을 골라 주세요.",
    })
  })
})
