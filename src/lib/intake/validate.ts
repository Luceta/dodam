// 초진 접수 글쓰기·수정의 입력 검증(PRD 11-1, 13-2). 서버가 다시 검사하는 기준이며 화면 검사와 같은 규칙이다.
// 오류 문구는 원문이 없어 사용자가 확인한 문구를 쓴다(2026-11-13, 확인 필요 30번). 동의 안내도 같은 말투로 둔다(사용자 요청 2026-12-22).
// 글 비밀번호 문구만 잠정으로 썼다(확인 필요 12번, 사용자 요청으로 작성 2026-11-06).
import { isValidPublicId } from "../ids"
import { PASSWORD_MIN_LENGTH } from "./policy"

/** 특이 사항 최대 글자 수(PRD 13-2, 잠정) */
export const MEMO_MAX_LENGTH = 500
/** 접수 글 제목. 환자가 쓰지 않고 새 글·수정 모두 이 문구로 저장한다(사용자 결정 2026-12-22) */
export const INTAKE_TITLE = "초진 접수 신청"
const NAME_MAX_LENGTH = 40
/** 마감된 진료실을 골라 보냈을 때(마감 직전에 열어 둔 화면 등). 문구는 잠정(사용자 확인 필요) */
export const ROOM_CLOSED_ERROR =
  "선택한 진료실은 접수가 마감되었습니다. 다른 선생님을 골라 주세요."

export type IntakeField =
  | "password"
  | "name"
  | "residentIdFront7"
  | "phone"
  | "preferredDoctor"
  | "memo"
  | "consent"

export type IntakeFieldErrors = Partial<Record<IntakeField, string>>

export type IntakeInput = {
  /** 항상 INTAKE_TITLE(사용자 결정 2026-12-22) */
  title: string
  /** 비밀글 여부. 새 글·수정 모두 항상 true(사용자 결정 2026-12-22) */
  isSecret: boolean
  /** 새 글만. 수정에는 없다 */
  password?: string
  name: string
  /** "YYMMDD-N" 으로 맞춘 값 */
  residentIdFront7: string
  phone: string
  /** 진료실 번호. 없으면 상관없음 */
  preferredDoctor?: number
  memo?: string
  consentAgreed: true
  /** 동의한 문구의 버전(intake-copy.consentVersion) */
  consentVersion: number
  submissionKey: string
}

/** 화면에 다시 채울 값(비밀번호는 다시 채우지 않는다) */
export type IntakeDraft = Partial<
  Record<Exclude<IntakeField, "password" | "consent">, string>
> & { isSecret?: boolean }

const text = (form: FormData, name: string) =>
  String(form.get(name) ?? "").trim()

/**
 * 생년월일(주민등록번호 앞 6자리, YYMMDD). "900101" → "900101".
 * 사용자 결정 2026-11-16: 성별 숫자(7번째)는 받지 않는다(개인정보 최소 수집, 병원 생년월일 찾기와 같은 6자리).
 * 습관대로 "900101-1"처럼 성별 숫자까지 적어도 받고 앞 6자리만 남긴다. 달력에 없는 날이면 undefined.
 * 저장 칸 이름(residentIdFront7)은 예전 이름 그대로이고, 그 전에 7자리로 받은 글은 값이 그대로 남는다
 */
export function normalizeBirthDate(value: string): string | undefined {
  const match = /^(\d{2})(\d{2})(\d{2})(?:-?[1-8])?$/.exec(
    value.replace(/\s/g, ""),
  )
  if (!match) return undefined
  const month = Number(match[2])
  const day = Number(match[3])
  // 세기를 모르므로 2월 29일은 받는다
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
  if (days === undefined || day < 1 || day > days) return undefined
  return `${match[1]}${match[2]}${match[3]}`
}

/** 국내 전화번호(휴대전화·지역번호). 숫자와 하이픈만, 숫자 9~11자리 */
export function isValidPhone(value: string): boolean {
  if (!/^[\d-]+$/.test(value)) return false
  const digits = value.replace(/-/g, "")
  return /^0\d{8,10}$/.test(digits)
}

/** 폼에 적힌 그대로의 값. 입력 오류·저장 실패 때 폼을 다시 채운다(쓰던 내용이 지워지지 않게) */
export function draftFromForm(form: FormData): IntakeDraft {
  return {
    name: text(form, "name"),
    residentIdFront7: text(form, "residentIdFront7"),
    phone: text(form, "phone"),
    memo: text(form, "memo"),
    preferredDoctor: text(form, "preferredDoctor"),
    // 접수 글은 모두 비밀글이다(체크 칸 없음, 사용자 결정 2026-12-22)
    isSecret: true,
  }
}

export function validateIntakeForm(
  form: FormData,
  options: {
    mode: "new" | "edit"
    doctorRooms: readonly number[]
    /** 접수 마감된 진료실 번호(room-closing.ts closedRoomNumbers). 이 번호는 받지 않는다 */
    closedRooms?: readonly number[]
    /** 수정 때 이미 저장된 진료실. 그 사이 마감됐어도 그대로 두는 것은 받는다 */
    keepRoom?: number
    consentVersion: number
  },
):
  | { ok: true; input: IntakeInput }
  | {
      ok: false
      errors: IntakeFieldErrors
      /** 칸이 아닌 오류. 폼 위에 보인다(intake-form.tsx formError) */
      formError?: string
      draft: IntakeDraft
    } {
  const errors: IntakeFieldErrors = {}
  let formError: string | undefined
  // 제목은 화면에서 고칠 수 없고(값도 보내지 않음), 보낸 값과 관계없이 고정 문구로 저장한다(사용자 결정 2026-12-22)
  const title = INTAKE_TITLE
  const password = String(form.get("password") ?? "")
  const name = text(form, "name")
  const residentRaw = text(form, "residentIdFront7")
  const phone = text(form, "phone")
  const doctorRaw = text(form, "preferredDoctor")
  const memo = text(form, "memo")
  // 접수 글은 모두 비밀글이다. 화면에 고르는 칸이 없고, 보낸 값과 관계없이 비밀글로 저장한다(사용자 결정 2026-12-22)
  const isSecret = true
  const submissionKey = text(form, "submissionKey")

  if (options.mode === "new" && password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `글 비밀번호를 ${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.`
  }

  if (!name) errors.name = "이름을 입력해 주세요."
  else if (name.length > NAME_MAX_LENGTH)
    errors.name = `이름은 ${NAME_MAX_LENGTH}자 이하로 입력해 주세요.`

  const residentIdFront7 = normalizeBirthDate(residentRaw)
  if (!residentIdFront7)
    errors.residentIdFront7 = "생년월일 6자리를 900101 형식으로 입력해 주세요."

  if (!isValidPhone(phone))
    errors.phone = "전화번호를 확인해 주세요. (예: 010-1234-5678)"

  let preferredDoctor: number | undefined
  if (doctorRaw && doctorRaw !== "any") {
    const room = Number(doctorRaw)
    if (!options.doctorRooms.includes(room))
      errors.preferredDoctor = "희망하는 의사 선생님을 다시 선택해 주세요."
    // 마감된 진료실은 새로 고를 수 없다(사용자 결정 2026-12-22). 수정 때 원래 고른 진료실을 그대로 두는 것만 받는다
    else if (options.closedRooms?.includes(room) && room !== options.keepRoom)
      errors.preferredDoctor = ROOM_CLOSED_ERROR
    else preferredDoctor = room
  }

  if (memo.length > MEMO_MAX_LENGTH)
    errors.memo = `기타 특이 사항은 ${MEMO_MAX_LENGTH}자 이하로 입력해 주세요.`

  if (options.mode === "new" && !form.get("consent"))
    errors.consent = "개인정보 수집·이용에 동의해 주세요."

  // 멱등 키는 화면이 만든 무작위 값이다. 형식이 틀리면 직접 만든 요청이라 거절한다.
  // 예전에는 제목 칸에 붙였으나 제목은 이제 고칠 수 없는 칸이라 폼 위 안내로 보낸다
  if (options.mode === "new" && !isValidPublicId(submissionKey))
    formError = "화면을 새로 고친 뒤 다시 작성해 주세요."

  if (Object.keys(errors).length > 0 || formError) {
    return {
      ok: false,
      errors,
      formError,
      draft: draftFromForm(form),
    }
  }
  return {
    ok: true,
    input: {
      title,
      isSecret,
      password: options.mode === "new" ? password : undefined,
      name,
      residentIdFront7: residentIdFront7!,
      phone,
      preferredDoctor,
      memo: memo || undefined,
      consentAgreed: true,
      consentVersion: options.consentVersion,
      submissionKey,
    },
  }
}
