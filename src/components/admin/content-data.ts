import "server-only"

import type { Payload, PayloadRequest } from "payload"

import {
  toClinicHours,
  toFacilityGallery,
  toFaq,
  toHomeHero,
  toStaffMember,
  toStaticImage,
  toTreatmentPrograms,
} from "@/lib/content/payload-source"
import type { StaffMember } from "@/lib/content/types"

import {
  counselorCareerGroups,
  workdayLabels,
  type AdminBanner,
  type AdminBook,
  type AdminCounselor,
  type AdminDoctor,
  type AdminFacilityZone,
  type AdminFaq,
  type AdminHomeHero,
  type AdminHoursDay,
  type AdminProgram,
} from "./content-types"
import { clinicHoursWeekdays } from "./clinic-hours-input"
import { toDoctorCareerTexts } from "./staff-edit"

// 2차 콘텐츠 관리 화면의 데이터 로드(Task 024-1). 뷰(views/content-views.tsx)가 역할을 확인한 뒤 부른다.
// - 관리 화면은 방금 저장한 값을 봐야 하므로 캐시하지 않는다("use cache" 금지). 요청마다 DB 에서 읽는다.
// - 로그인한 사람의 권한으로 읽는다(overrideAccess: false). 콘텐츠 읽기는 활성 직원 전부, media 읽기는 공개다.
// - 공개 화면과 같은 변환(payload-source.ts)을 써서 값 꼴을 맞추고, 저장에 필요한 id(media id, 목록 줄 id)만 더 꺼낸다.
// - 의료진·상담진은 노출 여부와 상관없이 모두 보여 준다(숨긴 분도 고칠 수 있게). 순서는 공개 화면과 같은 order → id.

type User = NonNullable<PayloadRequest["user"]>
type Doc = Record<string, unknown>

/** 관계 칸(id 또는 채워 읽은 문서)의 id. 비었으면 null */
function relationIdOrNull(value: unknown): number | null {
  const id =
    value != null && typeof value === "object" && "id" in value
      ? (value as { id: unknown }).id
      : value
  return typeof id === "number" ? id : null
}

export async function loadAdminFacilityZones(
  payload: Payload,
  user: User,
): Promise<AdminFacilityZone[]> {
  const doc = (await payload.findGlobal({
    slug: "facility-gallery",
    depth: 1,
    overrideAccess: false,
    user,
  })) as unknown as Doc
  // 값 검사는 공개 화면 변환에 맡기고(빈 칸이면 던진다), 줄 id·media id 는 원본 줄에서 꺼낸다
  const { zones } = toFacilityGallery(doc)
  const rawZones = (doc.zones ?? []) as Doc[]
  return zones.map((zone, zoneIndex) => {
    const rawZone = rawZones[zoneIndex]
    const rawPhotos = (rawZone?.photos ?? []) as Doc[]
    return {
      id: String(rawZone?.id ?? `zone-${zoneIndex}`),
      name: zone.name,
      isNew: false,
      photos: zone.photos.map((item, index) => ({
        id: String(rawPhotos[index]?.id ?? `${zoneIndex}-${index}`),
        mediaId: relationIdOrNull(rawPhotos[index]?.photo),
        photo: item.photo,
        caption: item.caption,
      })),
    }
  })
}

async function readStaffDocs(
  payload: Payload,
  user: User,
  kind: StaffMember["kind"],
): Promise<{ member: StaffMember; photoMediaId: number | null }[]> {
  const { docs } = await payload.find({
    collection: "staff-members",
    where: { kind: { equals: kind } },
    sort: ["order", "id"],
    depth: 1,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return (docs as unknown as Doc[]).map((doc) => ({
    member: toStaffMember(doc),
    photoMediaId: relationIdOrNull(doc.photo),
  }))
}

export async function loadAdminDoctors(
  payload: Payload,
  user: User,
): Promise<AdminDoctor[]> {
  const rows = await readStaffDocs(payload, user, "doctor")
  return rows.map(({ member, photoMediaId }) => ({
    id: member.id,
    name: member.name,
    title: member.title,
    roomNumber: member.roomNumber ?? null,
    summary: member.summary,
    photoMediaId,
    photo: member.photo,
    // 진료 요일이 비어 있는 요일은 "진료"로 보여 준다(1차 더미와 같다). 저장하면 월~토가 모두 채워진다
    days: workdayLabels.map(({ day, label }) => ({
      day,
      label,
      status:
        member.weeklySchedule?.find((entry) => entry.day === day)?.status ??
        "open",
    })),
    careers: toDoctorCareerTexts(member.careers),
  }))
}

export async function loadAdminCounselors(
  payload: Payload,
  user: User,
): Promise<AdminCounselor[]> {
  const rows = await readStaffDocs(payload, user, "counselor")
  return rows.map(({ member, photoMediaId }, index) => ({
    id: member.id,
    name: member.name,
    title: member.title,
    photoMediaId,
    photo: member.photo,
    days: workdayLabels.map(({ day, label }) => ({
      day,
      label,
      isOn: member.counselingDays?.includes(day) ?? false,
    })),
    careerGroups: counselorCareerGroups.map(({ category, label }) => ({
      category,
      label,
      lines: member.careers
        .filter((career) => career.category === category)
        .map((career) => career.content),
    })),
    isCareerOpen: index === 0,
  }))
}

export async function loadAdminPrograms(
  payload: Payload,
  user: User,
): Promise<AdminProgram[]> {
  const doc = (await payload.findGlobal({
    slug: "treatment-programs",
    depth: 1,
    overrideAccess: false,
    user,
  })) as unknown as Doc
  // 값 검사는 공개 화면 변환에 맡기고(빈 칸이면 던진다), media id 는 원본 줄에서 꺼낸다
  const rawItems = (doc.items ?? []) as Doc[]
  return toTreatmentPrograms(doc).map((program, index) => ({
    id: `saved-${index}`,
    isNew: false,
    photoMediaId: relationIdOrNull(rawItems[index]?.photo),
    photo: program.image,
    name: program.name,
    description: program.description,
    target: program.target ?? "",
  }))
}

export async function loadAdminFaqs(
  payload: Payload,
  user: User,
): Promise<AdminFaq[]> {
  const { docs } = await payload.find({
    collection: "faqs",
    sort: ["order", "id"],
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return (docs as unknown as Doc[]).map(toFaq).map((faq, index) => ({
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    isOpen: index === 0,
  }))
}

/** 지금 공개 화면에 보이는 문구를 그대로 보여 준다(DB 가 비었으면 코드 기본 문구, toHomeHero) */
export async function loadAdminHomeHero(
  payload: Payload,
  user: User,
): Promise<AdminHomeHero> {
  const doc = (await payload.findGlobal({
    slug: "home-hero",
    depth: 0,
    overrideAccess: false,
    user,
  })) as unknown as Doc
  const hero = toHomeHero(doc)
  return { title: hero.titleLines.join("\n"), description: hero.description }
}

const hoursDayLabels = {
  mon: "월요일",
  tue: "화요일",
  wed: "수요일",
  thu: "목요일",
  fri: "금요일",
  sat: "토요일",
  sun: "일요일",
} as const

/** 월~일 7줄. 표에 없는 요일은 휴진으로 보여 준다(공개 화면과 같다). 빈 시각은 "" */
export async function loadAdminClinicHours(
  payload: Payload,
  user: User,
): Promise<AdminHoursDay[]> {
  const doc = (await payload.findGlobal({
    slug: "clinic-hours",
    depth: 0,
    overrideAccess: false,
    user,
  })) as unknown as Doc
  const { weekly } = toClinicHours(doc)
  return clinicHoursWeekdays.map((day) => {
    const row = weekly.find((item) => item.day === day)
    return {
      day,
      label: hoursDayLabels[day],
      isClosed: row?.isClosed ?? true,
      start: row?.start ?? "",
      end: row?.end ?? "",
      lunchStart: row?.lunchStart ?? "",
      lunchEnd: row?.lunchEnd ?? "",
    }
  })
}

/** 홈 사진 전부(숨긴 사진 포함), 캐러셀 순서대로(order → id) */
export async function loadAdminBanners(
  payload: Payload,
  user: User,
): Promise<AdminBanner[]> {
  const { docs } = await payload.find({
    collection: "banners",
    sort: ["order", "id"],
    depth: 1,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return (docs as unknown as Doc[]).map((doc) => ({
    id: Number(doc.id),
    mediaId: relationIdOrNull(doc.image),
    photo: toStaticImage(doc.image, "banners"),
    locationLabel: String(doc.locationLabel ?? ""),
    isVisible: doc.isVisible === true,
  }))
}

/** 역서 전부, 공개 화면과 같은 순서(order → id). 의료진 화면이 원장 줄마다 그 원장의 책을 고른다 */
export async function loadAdminBooks(
  payload: Payload,
  user: User,
): Promise<AdminBook[]> {
  const { docs } = await payload.find({
    collection: "books",
    sort: ["order", "id"],
    depth: 1,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return (docs as unknown as Doc[]).map((doc) => ({
    id: Number(doc.id),
    title: String(doc.title ?? ""),
    translatorIds: (Array.isArray(doc.translators) ? doc.translators : [])
      .map(relationIdOrNull)
      .filter((id): id is number => id != null),
    coverMediaId: relationIdOrNull(doc.cover),
    cover: toStaticImage(doc.cover, "books"),
  }))
}
