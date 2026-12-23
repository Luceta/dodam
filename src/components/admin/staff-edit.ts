import type { StaticImage, WeeklyScheduleStatus } from "@/lib/content/types"

import {
  counselorCareerGroups,
  doctorCareerGroups,
  NEW_DOCTOR_TITLE,
  workdayLabels,
  type AdminCounselingDay,
  type AdminCounselor,
  type AdminDoctor,
  type AdminScheduleDay,
  type CounselorCareerCategory,
  type DoctorCareerCategory,
  type DoctorCareerTexts,
  type Workday,
} from "./content-types"

// 의료진·상담진 화면(content-doctors.tsx, content-counselors.tsx)의 편집 순수 함수(Task 024-3).
// 화면 상태를 바꾸지 않고 새 배열을 돌려준다. 바뀌지 않은 사람·구분은 같은 객체를 그대로 둔다.
// 이름 고치기·사람 추가·삭제(× 아이콘)도 여기서 한다(사용자 결정 2026-11-14: 퇴사·교체 대비).
// 새로 추가한 사람은 저장 전까지 음수 임시 id 를 쓰고, 저장이 끝나면 서버가 돌려준 id 로 바꾼다(applyCreatedIds).

// ---------------------------------------------------------------------------
// 사람(의료진·상담진 공통): 이름·사진·추가·삭제
// ---------------------------------------------------------------------------

type Person = { id: number; name: string }
type WithPhoto = { id: number; photoMediaId: number | null; photo: StaticImage }

/** 아직 저장하지 않은(화면에서 추가한) 사람인지 */
export function isNewPerson(person: { id: number }): boolean {
  return person.id < 0
}

/** 의료진 줄 제목. 예: "임미정 원장". 이름을 아직 안 적은 새 원장은 "새 원장" */
export function doctorHeading({ name, title }: AdminDoctor): string {
  return name.trim() ? `${name.trim()} ${title}` : `새 ${title}`
}

/** 상담진 줄 제목. 예: "장수진 선생님". 이름을 아직 안 적은 새 상담진은 "새 상담진" */
export function counselorHeading({ name }: { name: string }): string {
  return name.trim() ? `${name.trim()} 선생님` : "새 상담진"
}

/** 새로 올린 사진으로 바꾼다(옛 사진 media 문서는 지우지 않는다) */
export function replacePhoto<T extends WithPhoto>(
  people: readonly T[],
  id: number,
  media: { id: number; image: StaticImage },
): T[] {
  return people.map((person) =>
    person.id === id
      ? { ...person, photoMediaId: media.id, photo: media.image }
      : person,
  )
}

/**
 * 새 사진의 설명 글(alt). 화면에서 묻지 않는다(사용자 결정 2026-11-14: 화면 낭독기용 칸은 직원이 헷갈려 두지 않는다).
 * 지금 사진들과 같은 꼴인 "이름 직함 사진"(예: "임미정 원장 사진")을 지금 이름으로 만든다.
 * 이름을 고친 뒤 올린 사진도 새 이름으로 읽힌다. 이름이 비어 있으면 "직함 사진"
 */
export function staffPhotoAlt(name: string, title: string): string {
  return [name.trim(), title.trim(), "사진"].filter(Boolean).join(" ")
}

/** 이름(직함 빼고)을 고친다 */
export function renamePerson<T extends Person>(
  people: readonly T[],
  id: number,
  name: string,
): T[] {
  return people.map((person) =>
    person.id === id ? { ...person, name } : person,
  )
}

/** × 로 사람을 목록에서 뺀다. "저장"을 눌러야 DB 에서 지워진다 */
export function removePerson<T extends { id: number }>(
  people: readonly T[],
  id: number,
): T[] {
  return people.filter((person) => person.id !== id)
}

/**
 * 사람을 뺀 뒤 포커스를 둘 곳. × 버튼이 사라져 포커스가 흩어지지 않게 한다(내부시설 focusAfterRemove 와 같은 규칙).
 * 다음 사람의 × → 앞 사람의 × → "+ 추가" 버튼
 */
export function focusAfterPersonRemove(
  people: readonly { id: number }[],
  id: number,
): { kind: "person"; id: number } | { kind: "add" } {
  const index = people.findIndex((person) => person.id === id)
  const next = people[index + 1] ?? people[index - 1]
  return next && next.id !== id
    ? { kind: "person", id: next.id }
    : { kind: "add" }
}

/** 저장이 끝난 뒤 새 사람의 임시 id 를 서버가 만든 id 로 바꾼다. createdIds 는 새 사람이 목록에 있는 순서와 같다 */
export function applyCreatedIds<T extends { id: number }>(
  people: readonly T[],
  createdIds: readonly number[],
): T[] {
  let next = 0
  return people.map((person) =>
    isNewPerson(person) && next < createdIds.length
      ? { ...person, id: createdIds[next++] }
      : person,
  )
}

const emptyPhoto: StaticImage = { src: "", alt: "" }

// ---------------------------------------------------------------------------
// 의료진: 진료 요일
// ---------------------------------------------------------------------------

const scheduleCycle: readonly WeeklyScheduleStatus[] = [
  "open",
  "morningOnly",
  "afternoonOnly",
  "closed",
]

/** 요일 버튼을 누를 때마다 진료 → 오전만 → 오후만 → 휴진 → 진료 */
export function nextScheduleStatus(
  status: WeeklyScheduleStatus,
): WeeklyScheduleStatus {
  const index = scheduleCycle.indexOf(status)
  return scheduleCycle[(index + 1) % scheduleCycle.length]
}

export function cycleDoctorDay(
  doctors: readonly AdminDoctor[],
  id: number,
  day: Workday,
): AdminDoctor[] {
  return doctors.map((doctor) =>
    doctor.id === id
      ? {
          ...doctor,
          days: doctor.days.map((entry): AdminScheduleDay =>
            entry.day === day
              ? { ...entry, status: nextScheduleStatus(entry.status) }
              : entry,
          ),
        }
      : doctor,
  )
}

/**
 * 새 원장의 진료실 번호: 지금 화면의 원장 번호 중 가장 큰 값 + 1(원장 수는 정해 두지 않는다, 사용자 요청 2026-12-22).
 * 빈 번호를 다시 쓰지 않아 지운 원장 앞으로 남은 접수 글의 희망 의사가 새 원장 이름으로 보이는 일을 줄인다
 */
export function nextRoomNumber(doctors: readonly AdminDoctor[]): number {
  return Math.max(0, ...doctors.map(({ roomNumber }) => roomNumber ?? 0)) + 1
}

/**
 * "+ 원장 추가"로 만드는 빈 원장. 진료실 번호는 nextRoomNumber 로 정해 받고,
 * 진료 요일은 모두 "진료"로 둔다(요일 버튼은 진료 → 오전만 → 휴진 순서라 진료 요일이 많으면 누를 일이 적다)
 */
export function newDoctor(id: number, roomNumber: number | null): AdminDoctor {
  return {
    id,
    name: "",
    title: NEW_DOCTOR_TITLE,
    roomNumber,
    summary: "",
    photoMediaId: null,
    photo: emptyPhoto,
    days: workdayLabels.map(({ day, label }) => ({
      day,
      label,
      status: "open",
    })),
    careers: emptyDoctorCareers(),
  }
}

/** 한 줄 약력을 고친다(새 원장·기존 원장 모두 같은 칸, 사용자 승인 2026-12-23) */
export function setDoctorSummary(
  doctors: readonly AdminDoctor[],
  id: number,
  summary: string,
): AdminDoctor[] {
  return doctors.map((doctor) =>
    doctor.id === id ? { ...doctor, summary } : doctor,
  )
}

// ---------------------------------------------------------------------------
// 의료진: 약력 세 칸(학력·수련, 경력, 학회·자격·연수)
// 칸 하나에 약력 줄을 한 줄에 하나씩 적는다. 적은 한 줄이 공개 원장 상세에 한 줄로 보인다(사용자 승인 2026-12-23).
// 수상·논문(award)은 칸이 없다. 저장할 때 서버가 DB 의 수상·논문 줄을 그대로 뒤에 붙인다(mergeDoctorCareers)
// ---------------------------------------------------------------------------

function emptyDoctorCareers(): DoctorCareerTexts {
  return { education: "", career: "", affiliation: "" }
}

/** DB 약력 줄 → 화면의 세 칸. 같은 구분의 줄을 순서대로 "\n" 으로 잇는다(수상·논문 줄은 칸이 없어 뺀다) */
export function toDoctorCareerTexts(
  careers: readonly { category: string; content: string }[],
): DoctorCareerTexts {
  const texts = emptyDoctorCareers()
  for (const { category } of doctorCareerGroups) {
    texts[category] = careers
      .filter((career) => career.category === category)
      .map((career) => career.content)
      .join("\n")
  }
  return texts
}

/** 칸 글 → 약력 줄. 줄마다 앞뒤 공백을 지우고, 빈 줄은 버린다 */
export function splitCareerText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** 세 칸 → 저장할 약력 줄. 학력·수련 → 경력 → 학회·자격·연수 순서 */
export function doctorCareerLines(
  texts: DoctorCareerTexts,
): { category: DoctorCareerCategory; content: string }[] {
  return doctorCareerGroups.flatMap(({ category }) =>
    splitCareerText(texts[category]).map((content) => ({ category, content })),
  )
}

/** 약력 칸 하나를 고친다 */
export function setDoctorCareer(
  doctors: readonly AdminDoctor[],
  id: number,
  category: DoctorCareerCategory,
  text: string,
): AdminDoctor[] {
  return doctors.map((doctor) =>
    doctor.id === id
      ? { ...doctor, careers: { ...doctor.careers, [category]: text } }
      : doctor,
  )
}

/** 저장이 끝난 뒤 화면 칸도 서버가 저장한 꼴(빈 줄·앞뒤 공백 없음)로 맞춘다. 바뀔 것이 없는 원장은 같은 객체 */
export function tidyDoctorCareers(
  doctors: readonly AdminDoctor[],
): AdminDoctor[] {
  return doctors.map((doctor) => {
    const tidy = toDoctorCareerTexts(doctorCareerLines(doctor.careers))
    const changed = doctorCareerGroups.some(
      ({ category }) => tidy[category] !== doctor.careers[category],
    )
    return changed ? { ...doctor, careers: tidy } : doctor
  })
}

/** 약력 칸의 처음 높이(줄 수). 적은 줄 수 + 1, 최소 3줄. 그 뒤로는 직원이 세로로 늘이고 줄인다 */
export function careerTextRows(text: string): number {
  return Math.max(3, text.split(/\r?\n/).length + 1)
}

export type DoctorSaveRow = {
  /** 기존 원장이면 문서 id. 새 원장이면 없다 */
  id?: number
  name: string
  /** 새 원장만 보낸다 */
  roomNumber?: number
  summary: string
  photoMediaId: number
  weeklySchedule: { day: Workday; status: WeeklyScheduleStatus }[]
  /** 세 칸의 약력 줄(수상·논문 빼고). 서버가 DB 의 수상·논문 줄을 뒤에 붙여 저장한다 */
  careers: { category: DoctorCareerCategory; content: string }[]
}

/**
 * 저장할 값(saveDoctors 입력). 목록에 없는 기존 원장은 서버가 지운다.
 * 사진이 없으면(사진 문서가 지워졌거나 새 원장이 아직 고르지 않은 경우) 0 을 보내
 * 서버 검증이 "N번째 원장: 사진을 골라 주세요."로 거부하게 한다(content-input.ts parseDoctors)
 */
export function toDoctorSaveInput(
  doctors: readonly AdminDoctor[],
): DoctorSaveRow[] {
  return doctors.map((doctor) => {
    const common = {
      name: doctor.name,
      summary: doctor.summary,
      photoMediaId: doctor.photoMediaId ?? 0,
      weeklySchedule: doctor.days.map(({ day, status }) => ({ day, status })),
      careers: doctorCareerLines(doctor.careers),
    }
    return isNewPerson(doctor)
      ? { ...common, roomNumber: doctor.roomNumber ?? 0 }
      : { id: doctor.id, ...common }
  })
}

// ---------------------------------------------------------------------------
// 상담진: 상담 요일·약력 줄
// ---------------------------------------------------------------------------

/** 화면에서 고치는 약력 줄. key 는 화면 안에서만 쓰는 임시 키다(같은 글자의 줄이 두 개여도 따로 고쳐지게) */
export type EditableCareerLine = { key: string; content: string }

export type EditableCareerGroup = {
  category: CounselorCareerCategory
  label: string
  lines: readonly EditableCareerLine[]
}

/** 내용이 있는 약력 줄이 하나라도 있으면 true. 없으면 펼치는 버튼을 "약력 추가"로 보인다(사용자 요청 2026-12-22) */
export function hasCareerLines(counselor: {
  careerGroups: readonly EditableCareerGroup[]
}): boolean {
  return counselor.careerGroups.some((group) =>
    group.lines.some((line) => line.content.trim() !== ""),
  )
}

export type EditableCounselor = Omit<
  AdminCounselor,
  "careerGroups" | "isCareerOpen"
> & {
  careerGroups: readonly EditableCareerGroup[]
  isCareerOpen: boolean
}

/**
 * 서버가 넘긴 상담진 목록 → 화면 상태. 약력 줄마다 임시 키를 붙인다(상담진 id-구분-처음 자리).
 * "+ 줄 추가"로 만드는 줄은 화면이 "new-" 로 시작하는 다른 키를 붙인다
 */
export function toEditableCounselors(
  counselors: readonly AdminCounselor[],
): EditableCounselor[] {
  return counselors.map((counselor) => ({
    ...counselor,
    careerGroups: counselor.careerGroups.map((group) => ({
      ...group,
      lines: group.lines.map((content, index) => ({
        key: `${counselor.id}-${group.category}-${index}`,
        content,
      })),
    })),
  }))
}

/** "+ 상담진 추가"로 만드는 빈 상담진. 상담 요일은 모두 꺼 두고, 약력은 펼쳐서 바로 적게 한다 */
export function newCounselor(id: number): EditableCounselor {
  return {
    id,
    name: "",
    title: "",
    photoMediaId: null,
    photo: emptyPhoto,
    days: workdayLabels.map(({ day, label }) => ({ day, label, isOn: false })),
    careerGroups: counselorCareerGroups.map(({ category, label }) => ({
      category,
      label,
      lines: [],
    })),
    isCareerOpen: true,
  }
}

/** 새 상담진의 직함을 고친다(기존 상담진은 이 칸이 화면에 없다) */
export function setCounselorTitle(
  counselors: readonly EditableCounselor[],
  id: number,
  title: string,
): EditableCounselor[] {
  return updateCounselor(counselors, id, (counselor) => ({
    ...counselor,
    title,
  }))
}

function updateCounselor(
  counselors: readonly EditableCounselor[],
  id: number,
  change: (counselor: EditableCounselor) => EditableCounselor,
): EditableCounselor[] {
  return counselors.map((counselor) =>
    counselor.id === id ? change(counselor) : counselor,
  )
}

export function toggleCounselingDay(
  counselors: readonly EditableCounselor[],
  id: number,
  day: Workday,
): EditableCounselor[] {
  return updateCounselor(counselors, id, (counselor) => ({
    ...counselor,
    days: counselor.days.map((entry): AdminCounselingDay =>
      entry.day === day ? { ...entry, isOn: !entry.isOn } : entry,
    ),
  }))
}

export function toggleCareerOpen(
  counselors: readonly EditableCounselor[],
  id: number,
): EditableCounselor[] {
  return updateCounselor(counselors, id, (counselor) => ({
    ...counselor,
    isCareerOpen: !counselor.isCareerOpen,
  }))
}

function updateGroup(
  counselors: readonly EditableCounselor[],
  id: number,
  category: CounselorCareerCategory,
  change: (lines: readonly EditableCareerLine[]) => EditableCareerLine[],
): EditableCounselor[] {
  return updateCounselor(counselors, id, (counselor) => ({
    ...counselor,
    careerGroups: counselor.careerGroups.map((group) =>
      group.category === category
        ? { ...group, lines: change(group.lines) }
        : group,
    ),
  }))
}

export function setCareerLine(
  counselors: readonly EditableCounselor[],
  id: number,
  category: CounselorCareerCategory,
  key: string,
  content: string,
): EditableCounselor[] {
  return updateGroup(counselors, id, category, (lines) =>
    lines.map((line) => (line.key === key ? { ...line, content } : line)),
  )
}

/** "+ 줄 추가": 구분 끝에 빈 줄을 붙인다(비워 두고 저장하면 서버가 뺀다) */
export function appendCareerLine(
  counselors: readonly EditableCounselor[],
  id: number,
  category: CounselorCareerCategory,
  key: string,
): EditableCounselor[] {
  return updateGroup(counselors, id, category, (lines) => [
    ...lines,
    { key, content: "" },
  ])
}

export function removeCareerLine(
  counselors: readonly EditableCounselor[],
  id: number,
  category: CounselorCareerCategory,
  key: string,
): EditableCounselor[] {
  return updateGroup(counselors, id, category, (lines) =>
    lines.filter((line) => line.key !== key),
  )
}

/**
 * 줄을 뺀 뒤 포커스를 둘 곳. 삭제 버튼이 사라져 포커스가 흩어지지 않게 한다(내부시설 focusAfterRemove 와 같은 규칙).
 * 같은 구분의 다음 줄 삭제 버튼 → 앞 줄 삭제 버튼 → 그 구분의 "+ 줄 추가"
 */
export function focusAfterCareerRemove(
  counselors: readonly EditableCounselor[],
  id: number,
  category: CounselorCareerCategory,
  key: string,
): { kind: "line"; key: string } | { kind: "add" } | null {
  const lines = counselors
    .find((counselor) => counselor.id === id)
    ?.careerGroups.find((group) => group.category === category)?.lines
  const index = lines?.findIndex((line) => line.key === key) ?? -1
  if (!lines || index === -1) return null
  const next = lines[index + 1] ?? lines[index - 1]
  return next ? { kind: "line", key: next.key } : { kind: "add" }
}

/** 저장이 끝난 뒤 화면에서도 빈 줄을 뺀다(서버가 빼고 저장하므로 새로 고친 화면과 같게) */
export function dropBlankCareerLines(
  counselors: readonly EditableCounselor[],
): EditableCounselor[] {
  return counselors.map((counselor) =>
    counselor.careerGroups.some((group) =>
      group.lines.some((line) => !line.content.trim()),
    )
      ? {
          ...counselor,
          careerGroups: counselor.careerGroups.map((group) => ({
            ...group,
            lines: group.lines.filter((line) => line.content.trim()),
          })),
        }
      : counselor,
  )
}

export type CounselorSaveRow = {
  /** 기존 상담진이면 문서 id. 새 상담진이면 없다 */
  id?: number
  name: string
  /** 새 상담진만 보낸다 */
  title?: string
  photoMediaId: number
  counselingDays: Workday[]
  careers: { category: CounselorCareerCategory; content: string }[]
}

/**
 * 저장할 값(saveCounselors 입력). 상담 요일은 켠 요일만, 약력은 구분 순서(자격 → 경력)대로 펼친다.
 * 목록에 없는 기존 상담진은 서버가 지운다.
 * 빈 줄·앞뒤 공백은 서버가 정리한다(content-input.ts parseCounselors). 사진이 없으면 0(toDoctorSaveInput 과 같다)
 */
export function toCounselorSaveInput(
  counselors: readonly EditableCounselor[],
): CounselorSaveRow[] {
  return counselors.map((counselor) => {
    const common = {
      name: counselor.name,
      photoMediaId: counselor.photoMediaId ?? 0,
      counselingDays: counselor.days
        .filter(({ isOn }) => isOn)
        .map(({ day }) => day),
      careers: counselor.careerGroups.flatMap(({ category, lines }) =>
        lines.map(({ content }) => ({ category, content })),
      ),
    }
    return isNewPerson(counselor)
      ? { ...common, title: counselor.title }
      : { id: counselor.id, ...common }
  })
}
