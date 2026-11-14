import type { StaticImage, WeeklyScheduleStatus } from "@/lib/content/types"

import type {
  AdminCounselingDay,
  AdminCounselor,
  AdminDoctor,
  AdminScheduleDay,
  CounselorCareerCategory,
  Workday,
} from "./content-types"

// 의료진·상담진 화면(content-doctors.tsx, content-counselors.tsx)의 편집 순수 함수(Task 024-3).
// 화면 상태를 바꾸지 않고 새 배열을 돌려준다. 바뀌지 않은 사람·구분은 같은 객체를 그대로 둔다.

// ---------------------------------------------------------------------------
// 사진(의료진·상담진 공통)
// ---------------------------------------------------------------------------

type WithPhoto = { id: number; photoMediaId: number | null; photo: StaticImage }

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
 * 지금 사진의 설명 글을 그대로 쓰고, 없으면(사진이 지워진 경우) "이름 + 직함"
 */
export function photoAltFor(
  photo: StaticImage,
  defaultPhotoAlt: string,
): string {
  return photo.alt.trim() || defaultPhotoAlt
}

// ---------------------------------------------------------------------------
// 의료진: 진료 요일
// ---------------------------------------------------------------------------

const scheduleCycle: readonly WeeklyScheduleStatus[] = [
  "open",
  "morningOnly",
  "closed",
]

/** 요일 버튼을 누를 때마다 진료 → 오전만 → 휴진 → 진료 */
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
 * 저장할 값(saveDoctors 입력). 사진 관계가 비어 있으면(사진 문서가 지워진 경우) 0 을 보내
 * 서버 검증이 "N번째 원장: 사진을 골라 주세요."로 거부하게 한다(content-input.ts parseDoctors)
 */
export function toDoctorSaveInput(doctors: readonly AdminDoctor[]): {
  id: number
  photoMediaId: number
  weeklySchedule: { day: Workday; status: WeeklyScheduleStatus }[]
}[] {
  return doctors.map(({ id, photoMediaId, days }) => ({
    id,
    photoMediaId: photoMediaId ?? 0,
    weeklySchedule: days.map(({ day, status }) => ({ day, status })),
  }))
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

/**
 * 저장할 값(saveCounselors 입력). 상담 요일은 켠 요일만, 약력은 구분 순서(자격 → 경력)대로 펼친다.
 * 빈 줄·앞뒤 공백은 서버가 정리한다(content-input.ts parseCounselors). 사진 관계가 비면 0(toDoctorSaveInput 과 같다)
 */
export function toCounselorSaveInput(
  counselors: readonly EditableCounselor[],
): {
  id: number
  photoMediaId: number
  counselingDays: Workday[]
  careers: { category: CounselorCareerCategory; content: string }[]
}[] {
  return counselors.map(({ id, photoMediaId, days, careerGroups }) => ({
    id,
    photoMediaId: photoMediaId ?? 0,
    counselingDays: days.filter(({ isOn }) => isOn).map(({ day }) => day),
    careers: careerGroups.flatMap(({ category, lines }) =>
      lines.map(({ content }) => ({ category, content })),
    ),
  }))
}
