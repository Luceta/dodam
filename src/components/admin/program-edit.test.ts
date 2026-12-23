// 치료 프로그램 화면의 편집 순수 함수(program-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminProgram } from "./content-types"
import {
  addProgram,
  findProgramProblem,
  focusAfterProgramRemove,
  markProgramsSaved,
  programDisplayName,
  programHeading,
  programPhotoAlt,
  removeProgram,
  replaceProgramPhoto,
  toProgramSaveInput,
  updateProgram,
} from "./program-edit"

const program = (patch: Partial<AdminProgram> = {}): AdminProgram => ({
  id: "saved-0",
  isNew: false,
  photoMediaId: 7,
  photo: { src: "/api/media/file/a.jpg", alt: "a 사진" },
  name: "브레인맵 기반 평가",
  description: "치료 효과 평가",
  target: "",
  ...patch,
})

describe("updateProgram·replaceProgramPhoto", () => {
  it("고른 프로그램만 바꾸고 나머지는 같은 객체로 둔다", () => {
    const list = [program(), program({ id: "saved-1", name: "tDCS" })]
    const edited = updateProgram(list, "saved-1", { target: "우울증" })
    expect(edited[0]).toBe(list[0])
    expect(edited[1]).toEqual({ ...list[1], target: "우울증" })

    const image = { src: "/api/media/file/b.jpg", alt: "tDCS 사진" }
    const photoed = replaceProgramPhoto(list, "saved-0", { id: 9, image })
    expect(photoed[0]).toEqual({ ...list[0], photoMediaId: 9, photo: image })
    expect(photoed[1]).toBe(list[1])
  })
})

describe("addProgram·removeProgram·focusAfterProgramRemove·markProgramsSaved", () => {
  it("새 프로그램은 맨 뒤에 사진·이름·설명이 빈 채로 붙는다", () => {
    const added = addProgram([program()], "new-1")
    expect(added).toHaveLength(2)
    expect(added[1]).toEqual({
      id: "new-1",
      isNew: true,
      photoMediaId: null,
      photo: { src: "", alt: "" },
      name: "",
      description: "",
      target: "",
    })
  })

  it("뺀 뒤 포커스는 다음 × → 앞 × → 추가 버튼", () => {
    const list = [
      program(),
      program({ id: "saved-1" }),
      program({ id: "saved-2" }),
    ]
    expect(focusAfterProgramRemove(list, "saved-1")).toEqual({
      kind: "program",
      id: "saved-2",
    })
    expect(focusAfterProgramRemove(list, "saved-2")).toEqual({
      kind: "program",
      id: "saved-1",
    })
    expect(focusAfterProgramRemove([program()], "saved-0")).toEqual({
      kind: "add",
    })
    expect(removeProgram(list, "saved-1").map(({ id }) => id)).toEqual([
      "saved-0",
      "saved-2",
    ])
  })

  it("저장에 성공하면 새 프로그램도 저장된 프로그램으로 본다", () => {
    const list = [program(), program({ id: "new-1", isNew: true })]
    const saved = markProgramsSaved(list)
    expect(saved[0]).toBe(list[0])
    expect(saved[1].isNew).toBe(false)
  })
})

describe("programHeading·programDisplayName·programPhotoAlt", () => {
  it("번호는 지금 목록 자리에서 매기고, 이름이 비면 번호만(새 프로그램은 '새 프로그램')", () => {
    expect(programHeading(program(), 0)).toBe("01 브레인맵 기반 평가")
    expect(programHeading(program(), 9)).toBe("10 브레인맵 기반 평가")
    expect(programHeading(program({ name: "  " }), 0)).toBe("01")
    expect(programHeading(program({ name: "", isNew: true }), 4)).toBe(
      "05 새 프로그램",
    )
    expect(programDisplayName(program({ name: "", isNew: true }))).toBe(
      "새 프로그램",
    )
  })

  it("사진 설명은 1차와 같은 꼴", () => {
    expect(programPhotoAlt(" rTMS ")).toBe("rTMS 사진")
    expect(programPhotoAlt("")).toBe("치료 프로그램 사진")
  })
})

describe("toProgramSaveInput·findProgramProblem", () => {
  it("저장 값은 목록 순서 그대로, 화면 id·사진 주소를 빼고, 사진이 비면 0", () => {
    expect(toProgramSaveInput([program({ photoMediaId: null })])).toEqual([
      {
        photoMediaId: 0,
        name: "브레인맵 기반 평가",
        description: "치료 효과 평가",
        target: "",
      },
    ])
  })

  it("하나를 빼고 새 프로그램을 더하면 남은 것 + 새 것(맨 뒤) 순서로 저장한다", () => {
    let list = [
      program(),
      program({ id: "saved-1", photoMediaId: 8, name: "tDCS" }),
    ]
    list = removeProgram(list, "saved-0")
    list = addProgram(list, "new-1")
    list = replaceProgramPhoto(list, "new-1", {
      id: 20,
      image: { src: "/api/media/file/c.jpg", alt: "rTMS 사진" },
    })
    list = updateProgram(list, "new-1", {
      name: "rTMS",
      description: "자기장 치료",
      target: "우울증",
    })
    expect(findProgramProblem(list)).toBe(null)
    expect(toProgramSaveInput(list)).toEqual([
      {
        photoMediaId: 8,
        name: "tDCS",
        description: "치료 효과 평가",
        target: "",
      },
      {
        photoMediaId: 20,
        name: "rTMS",
        description: "자기장 치료",
        target: "우울증",
      },
    ])
  })

  it("문제가 없으면 null", () => {
    expect(findProgramProblem([program(), program({ id: "saved-1" })])).toBe(
      null,
    )
  })

  it("처음 걸린 프로그램과 칸을 서버와 같은 문구로 알려 준다", () => {
    expect(
      findProgramProblem([program(), program({ id: "saved-1", name: "" })]),
    ).toEqual({
      id: "saved-1",
      field: "name",
      message: "2번째 프로그램: 이름을 입력해 주세요.",
    })
    expect(findProgramProblem([program({ description: " " })])).toEqual({
      id: "saved-0",
      field: "description",
      message: "1번째 프로그램: 설명을 입력해 주세요.",
    })
    expect(findProgramProblem([program({ photoMediaId: null })])).toEqual({
      id: "saved-0",
      field: "photo",
      message: "1번째 프로그램: 사진을 골라 주세요.",
    })
  })

  it("새 프로그램은 사진 → 이름 → 설명 순서로 빈 칸을 짚는다", () => {
    const list = addProgram([program()], "new-1")
    expect(findProgramProblem(list)).toEqual({
      id: "new-1",
      field: "photo",
      message: "2번째 프로그램: 사진을 골라 주세요.",
    })
    const photoed = replaceProgramPhoto(list, "new-1", {
      id: 21,
      image: { src: "/api/media/file/d.jpg", alt: "새 사진" },
    })
    expect(findProgramProblem(photoed)?.field).toBe("name")
    expect(
      findProgramProblem(updateProgram(photoed, "new-1", { name: "rTMS" }))
        ?.field,
    ).toBe("description")
  })

  it("프로그램이 하나도 없으면 짚을 칸이 없어 null(서버가 '하나 이상' 문구로 거부)", () => {
    expect(findProgramProblem([])).toBe(null)
  })
})
