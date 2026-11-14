import type { StaticImage } from "@/lib/content/types"

import { parseProgramItems } from "./content-input"
import type { AdminProgram } from "./content-types"

// 치료 프로그램 화면(content-programs.tsx)의 편집 순수 함수. 화면 상태를 바꾸지 않고 새 배열을 돌려준다.
// 프로그램은 목록 자리(index)로 가리킨다. 화면은 프로그램을 더하거나 빼지 않아 자리가 바뀌지 않는다.

export type ProgramField = "name" | "description" | "target"

export function updateProgram(
  programs: readonly AdminProgram[],
  index: number,
  patch: Partial<Pick<AdminProgram, ProgramField>>,
): AdminProgram[] {
  return programs.map((program, at) =>
    at === index ? { ...program, ...patch } : program,
  )
}

export function replaceProgramPhoto(
  programs: readonly AdminProgram[],
  index: number,
  media: { id: number; image: StaticImage },
): AdminProgram[] {
  return programs.map((program, at) =>
    at === index
      ? { ...program, photoMediaId: media.id, photo: media.image }
      : program,
  )
}

/** 줄 제목. 예: "01 브레인맵 기반 평가". 이름을 지운 채면 번호만 */
export function programHeading({ number, name }: AdminProgram): string {
  return [number, name.trim()].filter(Boolean).join(" ")
}

/** 새로 올리는 사진의 설명 글(alt). 1차 사진과 같은 꼴: "브레인맵 기반 평가 사진" */
export function programPhotoAlt(name: string): string {
  return `${name.trim() || "치료 프로그램"} 사진`
}

/** 저장할 값(saveTreatmentPrograms 입력). 사진이 지워져 비어 있으면 0 을 보내 서버가 "사진을 골라 주세요"로 거부한다 */
export function toProgramSaveInput(programs: readonly AdminProgram[]): {
  photoMediaId: number
  name: string
  description: string
  target: string
}[] {
  return programs.map(({ photoMediaId, name, description, target }) => ({
    photoMediaId: photoMediaId ?? 0,
    name,
    description,
    target,
  }))
}

/**
 * 저장 전 검사. 서버와 같은 검증(content-input.ts parseProgramItems)을 돌려 같은 문구를 쓰고,
 * 걸린 프로그램(목록에서 처음 걸린 것)과 칸을 알려 준다. 화면은 그 칸 아래에 문구를 보이고 포커스를 옮긴다.
 * 사진이 비어 걸린 경우는 칸이 아니라 "사진" 으로 알려 준다(사진 바꾸기 버튼으로 포커스)
 */
export function findProgramProblem(
  programs: readonly AdminProgram[],
): { index: number; field: ProgramField | "photo"; message: string } | null {
  const parsed = parseProgramItems(
    toProgramSaveInput(programs),
    programs.length,
  )
  if (parsed.ok) return null
  const index = programs.findIndex(
    (program) =>
      program.photoMediaId == null ||
      !program.name.trim() ||
      !program.description.trim(),
  )
  // 빈 칸이 아닌 이유(읽지 못한 값 등)는 칸을 짚을 수 없어 서버 응답처럼 위쪽 문구로만 보여 준다
  if (index === -1) return null
  const program = programs[index]
  const field =
    program.photoMediaId == null
      ? "photo"
      : !program.name.trim()
        ? "name"
        : "description"
  return { index, field, message: parsed.message }
}
