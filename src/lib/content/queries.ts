// ContentProvider 의 1차 구현: 코드 데이터(src/lib/content/data)를 읽는다(PRD 12-2, 13-5).
// 규약은 provider.ts 머리 주석을 따른다. 모든 함수는 "use cache" + cacheLife("max") + contentTags 의 cacheTag 다.
// 2차에는 함수 안쪽만 Payload 조회로 바뀌고, 같은 태그를 Payload 저장 훅이 만료시킨다. 화면 코드는 그대로다.
// 함수 안에서 new Date()·cookies()·headers() 를 쓰지 않는다. 현재 시각 비교는 부르는 쪽이 요청 시점에 한다.
import { cacheLife, cacheTag } from "next/cache"

import { banners } from "./data/banners"
import { books } from "./data/books"
import { clinicHours } from "./data/clinic-hours"
import { clinicInfo } from "./data/clinic-info"
import { closures } from "./data/closures"
import { facilityGallery } from "./data/facility-gallery"
import { faqs } from "./data/faqs"
import { intakeCopy } from "./data/intake-copy"
import { notices } from "./data/notices"
import { popups } from "./data/popups"
import { staffMembers } from "./data/staff-members"
import type { ContentProvider } from "./provider"
import { contentTags } from "./tags"
import type { NoticeId, PublishedNotice } from "./types"

const byOrder = <T extends { order: number }>(items: readonly T[]) =>
  [...items].sort((a, b) => a.order - b.order)

const isPublished = (
  notice: (typeof notices)[number],
): notice is PublishedNotice => notice.status === "published"

/** 공개 대상(isVisible)인 의료진·상담진, 표시 순서대로 */
export async function getStaffMembers() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.staffMembers)
  return byOrder(staffMembers.filter((member) => member.isVisible))
}

export async function getBooks() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.books)
  return byOrder(books)
}

export async function getNotices() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.notices)
  return notices.filter(isPublished)
}

export async function getNoticeById(id: NoticeId) {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.notices)
  return notices.filter(isPublished).find((notice) => notice.id === id)
}

/** 공개 대상(isVisible)인 홈 사진, 표시 순서대로 */
export async function getBanners() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.banners)
  return byOrder(banners.filter((banner) => banner.isVisible))
}

/** 켜진 팝업, 우선순위 순서대로. 노출 기간은 부르는 쪽이 요청 시점에 거른다 */
export async function getPopups() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.popups)
  return popups
    .filter((popup) => popup.isActive)
    .sort((a, b) => a.priority - b.priority)
}

export async function getClosures() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.closures)
  return closures
}

export async function getClinicHours() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.clinicHours)
  return clinicHours
}

export async function getClinicInfo() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.clinicInfo)
  return clinicInfo
}

export async function getFacilityGallery() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.facilityGallery)
  return facilityGallery
}

export async function getIntakeCopy() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.intakeCopy)
  return intakeCopy
}

export async function getFaqs() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.faqs)
  return byOrder(faqs)
}

// 계약(provider.ts)을 지키는지 타입으로 확인한다
export const contentProvider = {
  getStaffMembers,
  getBooks,
  getNotices,
  getNoticeById,
  getBanners,
  getPopups,
  getClosures,
  getClinicHours,
  getClinicInfo,
  getFacilityGallery,
  getIntakeCopy,
  getFaqs,
} satisfies ContentProvider

// 화면이 자주 쓰는 묶음. 캐시는 getStaffMembers 가 맡는다
export async function getDoctors() {
  return (await getStaffMembers()).filter((member) => member.kind === "doctor")
}

export async function getCounselors() {
  return (await getStaffMembers()).filter(
    (member) => member.kind === "counselor",
  )
}
