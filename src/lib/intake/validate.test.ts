// 초진 접수 입력 검증(PRD 11-1, 13-2). 값은 모두 가짜다.
import { describe, expect, it } from "vitest"

import {
  draftFromForm,
  INTAKE_TITLE,
  isValidPhone,
  normalizeBirthDate,
  validateIntakeForm,
} from "./validate"

const KEY = "Ab3dEf5hIj7lMn9pQr1tUv"

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [k, v] of Object.entries(values)) data.set(k, v)
  return data
}

const valid = {
  password: "1234",
  name: "홍길동",
  residentIdFront7: "900101",
  phone: "010-0000-0000",
  preferredDoctor: "2",
  memo: "종합심리검사 희망",
  consent: "on",
  submissionKey: KEY,
}

describe("형식 함수", () => {
  it("생년월일은 YYMMDD 6자리이고, 성별 숫자까지 적으면 앞 6자리만 남긴다", () => {
    expect(normalizeBirthDate("900101")).toBe("900101")
    expect(normalizeBirthDate(" 900101 ")).toBe("900101")
    expect(normalizeBirthDate("900101-1")).toBe("900101")
    expect(normalizeBirthDate("9001011")).toBe("900101")
    expect(normalizeBirthDate("000229")).toBe("000229")
    expect(normalizeBirthDate("900101-9")).toBeUndefined()
    expect(normalizeBirthDate("90010")).toBeUndefined()
    expect(normalizeBirthDate("901301")).toBeUndefined()
    expect(normalizeBirthDate("900431")).toBeUndefined()
  })
  it("전화번호는 0으로 시작하는 9~11자리", () => {
    expect(isValidPhone("010-0000-0000")).toBe(true)
    expect(isValidPhone("031-897-5333")).toBe(true)
    expect(isValidPhone("0101234")).toBe(false)
    expect(isValidPhone("010 0000 0000")).toBe(false)
  })
})

describe("validateIntakeForm", () => {
  const opts = {
    mode: "new" as const,
    doctorRooms: [1, 2, 3],
    consentVersion: 1,
  }

  it("올바른 값은 정리된 입력이 된다", () => {
    const result = validateIntakeForm(form(valid), opts)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.input.residentIdFront7).toBe("900101")
      expect(result.input.preferredDoctor).toBe(2)
    }
  })

  it("필수 누락·형식 오류는 칸마다 오류를 주고 비밀번호는 다시 채우지 않는다", () => {
    const result = validateIntakeForm(
      form({
        ...valid,
        password: "12",
        residentIdFront7: "abc",
        phone: "1",
        consent: "",
      }),
      opts,
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ["consent", "password", "phone", "residentIdFront7"].sort(),
      )
      expect(result.formError).toBeUndefined()
      expect(result.draft).not.toHaveProperty("password")
      expect(result.draft.name).toBe("홍길동")
    }
  })

  it("메모 500자 초과·없는 진료실·형식이 틀린 멱등 키는 거절한다", () => {
    const result = validateIntakeForm(
      form({
        ...valid,
        memo: "가".repeat(501),
        preferredDoctor: "9",
        submissionKey: "x",
      }),
      opts,
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.memo).toBeDefined()
      expect(result.errors.preferredDoctor).toBeDefined()
    }
  })

  it("멱등 키만 틀려도 거절하고, 칸이 아닌 폼 위 안내로 알린다", () => {
    const result = validateIntakeForm(
      form({ ...valid, submissionKey: "x" }),
      opts,
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors).toEqual({})
      expect(result.formError).toBe("화면을 새로 고친 뒤 다시 작성해 주세요.")
    }
  })

  it("제목은 보낸 값과 관계없이 항상 '초진 접수 신청'으로 저장한다", () => {
    expect(INTAKE_TITLE).toBe("초진 접수 신청")
    const withTitle = validateIntakeForm(
      form({ ...valid, title: "가".repeat(200) }),
      opts,
    )
    const without = validateIntakeForm(form(valid), opts)
    const edit = validateIntakeForm(form({ ...valid, title: "고친 제목" }), {
      ...opts,
      mode: "edit",
    })
    expect(withTitle.ok && withTitle.input.title).toBe("초진 접수 신청")
    expect(without.ok && without.input.title).toBe("초진 접수 신청")
    expect(edit.ok && edit.input.title).toBe("초진 접수 신청")
  })

  it("접수 글은 보낸 값과 관계없이 항상 비밀글이다", () => {
    const withValue = validateIntakeForm(
      form({ ...valid, isSecret: "on" }),
      opts,
    )
    const without = validateIntakeForm(form(valid), opts)
    expect(withValue.ok && withValue.input.isSecret).toBe(true)
    expect(without.ok && without.input.isSecret).toBe(true)
    const failed = validateIntakeForm(form({ ...valid, name: "" }), opts)
    expect(!failed.ok && failed.draft.isSecret).toBe(true)
  })

  it("상관없음은 희망 의사가 없다", () => {
    const result = validateIntakeForm(
      form({ ...valid, preferredDoctor: "any" }),
      opts,
    )
    expect(result.ok && result.input.preferredDoctor).toBeUndefined()
  })

  it("수정 모드는 비밀번호·동의 없이 통과한다", () => {
    const result = validateIntakeForm(
      form({ ...valid, password: "", consent: "" }),
      { ...opts, mode: "edit" },
    )
    expect(result.ok).toBe(true)
  })
})

describe("draftFromForm", () => {
  it("폼에 적힌 그대로의 값을 돌려준다(저장 실패 때 폼을 다시 채운다)", () => {
    const form = new FormData()
    // 제목은 고정이라 보내더라도 다시 채우지 않는다
    form.set("title", " 고친 제목 ")
    form.set("name", "홍길동")
    form.set("residentIdFront7", "900101-1")
    form.set("phone", "010-1234-5678")
    form.set("memo", "메모")
    form.set("preferredDoctor", "2")
    form.set("isSecret", "on")
    expect(draftFromForm(form)).toEqual({
      name: "홍길동",
      residentIdFront7: "900101-1",
      phone: "010-1234-5678",
      memo: "메모",
      preferredDoctor: "2",
      isSecret: true,
    })
    // 비밀글은 고르는 칸이 없어 항상 true
    form.delete("isSecret")
    expect(draftFromForm(form).isSecret).toBe(true)
  })
})
