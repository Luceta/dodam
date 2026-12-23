import type { StaticImage } from "@/lib/content/types"

import { parseProgramItems } from "./content-input"
import type { AdminProgram } from "./content-types"

// 치료 프로그램 화면(content-programs.tsx)의 편집 순수 함수. 화면 상태를 바꾸지 않고 새 배열을 돌려준다.
// 프로그램은 화면 안 id 로 가리킨다(저장하지 않는 값). 프로그램 추가·삭제(사용자 승인 2026-12-23)로 자리가 바뀌어도
// 같은 프로그램을 가리키게 한다. 순서 바꾸기는 두지 않는다(새 프로그램은 맨 뒤). 번호(01~)는 목록 자리에서 만든다.

export type ProgramField = "name" | "description" | "target"

/** 목록 자리에서 만든 번호. 1번째 → "01". 공개 화면(payload-source.ts programNumber)과 같은 꼴이다.
 * 그 파일은 Payload 서버 모듈을 불러와 클라이언트 화면에서 import 하지 않고 여기 따로 둔다 */
export function programNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

/** 목록 맨 뒤에 사진·이름·설명이 빈 새 프로그램을 붙인다. 사진 자리는 역서 "표지 없음"처럼 빈 주소로 둔다 */
export function addProgram(
  programs: readonly AdminProgram[],
  id: string,
): AdminProgram[] {
  return [
    ...programs,
    {
      id,
      isNew: true,
      photoMediaId: null,
      photo: { src: "", alt: "" },
      name: "",
      description: "",
      target: "",
    },
  ]
}

/** 프로그램을 목록에서 뺀다. 사진 media 문서는 지우지 않는다(다른 곳에서 쓸 수 있고 지우면 되돌릴 수 없다) */
export function removeProgram(
  programs: readonly AdminProgram[],
  id: string,
): AdminProgram[] {
  return programs.filter((program) => program.id !== id)
}

/**
 * 프로그램을 뺀 뒤 포커스를 둘 곳. × 버튼이 사라져 포커스가 흩어지지 않게 한다.
 * 다음 프로그램의 × → 앞 프로그램의 × → 위쪽 "+ 프로그램 추가" 순서(의료진·내부시설과 같다)
 */
export function focusAfterProgramRemove(
  programs: readonly AdminProgram[],
  id: string,
): { kind: "program"; id: string } | { kind: "add" } {
  const index = programs.findIndex((program) => program.id === id)
  const next =
    index === -1 ? undefined : (programs[index + 1] ?? programs[index - 1])
  return next ? { kind: "program", id: next.id } : { kind: "add" }
}

/** 저장에 성공한 뒤: 새 프로그램도 이제 저장된 프로그램으로 본다(다음 × 부터 확인 창을 띄운다) */
export function markProgramsSaved(
  programs: readonly AdminProgram[],
): AdminProgram[] {
  return programs.map((program) =>
    program.isNew ? { ...program, isNew: false } : program,
  )
}

export function updateProgram(
  programs: readonly AdminProgram[],
  id: string,
  patch: Partial<Pick<AdminProgram, ProgramField>>,
): AdminProgram[] {
  return programs.map((program) =>
    program.id === id ? { ...program, ...patch } : program,
  )
}

export function replaceProgramPhoto(
  programs: readonly AdminProgram[],
  id: string,
  media: { id: number; image: StaticImage },
): AdminProgram[] {
  return programs.map((program) =>
    program.id === id
      ? { ...program, photoMediaId: media.id, photo: media.image }
      : program,
  )
}

/** 버튼·확인 창에서 부르는 이름. 이름이 빈 새 프로그램은 "새 프로그램" */
export function programDisplayName({ name, isNew }: AdminProgram): string {
  return name.trim() || (isNew ? "새 프로그램" : "")
}

/**
 * 줄 제목. 예: "01 브레인맵 기반 평가". 번호는 지금 목록 자리에서 다시 매긴다(공개 화면과 같다).
 * 이름이 빈 새 프로그램은 "05 새 프로그램", 기존 프로그램의 이름을 지운 채면 번호만
 */
export function programHeading(program: AdminProgram, index: number): string {
  return [programNumber(index), programDisplayName(program)]
    .filter(Boolean)
    .join(" ")
}

/** 새로 올리는 사진의 설명 글(alt). 1차 사진과 같은 꼴: "브레인맵 기반 평가 사진" */
export function programPhotoAlt(name: string): string {
  return `${name.trim() || "치료 프로그램"} 사진`
}

/** 저장할 값(saveTreatmentPrograms 입력). 목록 순서가 번호 순서다. 사진이 비어 있으면 0 을 보내 서버가 "사진을 골라 주세요"로 거부한다 */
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
 * 사진이 비어 걸린 경우는 칸이 아니라 "사진" 으로 알려 준다(사진 버튼으로 포커스).
 * 프로그램이 하나도 없으면 짚을 칸이 없어 null 을 돌려주고, 서버가 같은 문구로 거부해 위쪽에 보인다
 */
export function findProgramProblem(
  programs: readonly AdminProgram[],
): { id: string; field: ProgramField | "photo"; message: string } | null {
  const parsed = parseProgramItems(toProgramSaveInput(programs))
  if (parsed.ok) return null
  const program = programs.find(
    (item) =>
      item.photoMediaId == null ||
      !item.name.trim() ||
      !item.description.trim(),
  )
  // 빈 칸이 아닌 이유(읽지 못한 값·빈 목록 등)는 칸을 짚을 수 없어 서버 응답처럼 위쪽 문구로만 보여 준다
  if (!program) return null
  const field =
    program.photoMediaId == null
      ? "photo"
      : !program.name.trim()
        ? "name"
        : "description"
  return { id: program.id, field, message: parsed.message }
}
